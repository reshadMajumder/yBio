import json
import re
from typing import Any, Dict

from bleach.css_sanitizer import CSSSanitizer
from bleach.sanitizer import Cleaner
from django.conf import settings
from google import genai
from google.genai import types


class GeminiHTMLDesignError(RuntimeError):
    pass


class GeminiHTMLDesignGenerator:
    def __init__(self, api_key: str | None = None, model: str | None = None):
        self.api_key = api_key or settings.GEMINI_API_KEY
        self.model = model or settings.GEMINI_MODEL
        self.client = genai.Client(api_key=self.api_key) if self.api_key else None
        self.model_candidates = self._build_model_candidates()

        self.css_sanitizer = CSSSanitizer(
            allowed_css_properties=[
                'color', 'background', 'background-color', 'background-image',
                'background-size', 'background-position',
                'font-size', 'font-weight', 'font-family', 'line-height',
                'text-align', 'text-transform', 'letter-spacing',
                'text-decoration',
                'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
                'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
                'border', 'border-radius', 'border-color', 'border-width',
                'display', 'grid', 'grid-template-columns', 'grid-template-rows',
                'grid-column', 'grid-row',
                'gap', 'row-gap', 'column-gap',
                'flex', 'flex-direction', 'justify-content', 'align-items',
                'align-self', 'justify-self',
                'width', 'max-width', 'min-width', 'min-height', 'height',
                'box-shadow', 'opacity', 'overflow',
                'position', 'top', 'right', 'bottom', 'left', 'z-index',
                'transform', 'transition',
                'object-fit',
            ]
        )
        self.html_cleaner = Cleaner(
            tags=[
                'div', 'section', 'main', 'header', 'footer', 'nav',
                'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span',
                'a', 'img', 'ul', 'ol', 'li', 'strong', 'em', 'small',
                'article', 'aside', 'figure', 'figcaption', 'button', 'br',
            ],
            attributes={
                '*': ['class', 'id', 'style', 'title', 'aria-label'],
                'a': ['href', 'target', 'rel'],
                'img': ['src', 'alt', 'width', 'height'],
                'button': ['type'],
            },
            protocols=['http', 'https', 'mailto', 'tel', 'data'],
            css_sanitizer=self.css_sanitizer,
            strip=True,
        )

    def generate(self, profile, prompt: str) -> Dict[str, str]:
        if not self.api_key:
            raise GeminiHTMLDesignError('GEMINI_API_KEY is not configured.')
        if self.client is None:
            raise GeminiHTMLDesignError('GEMINI client could not be initialized.')

        user_prompt = self._build_prompt(profile, prompt)
        last_error: Exception | None = None

        for model_name in self.model_candidates:
            try:
                payload = self._call_gemini(user_prompt, model_name)
                summary = str(payload.get('summary', 'AI generated design')).strip()[:255]
                html = self._sanitize_html(str(payload.get('html', '')))
                css = self._sanitize_css(str(payload.get('css', '')))

                if not html:
                    raise GeminiHTMLDesignError('Generated HTML is empty after sanitization.')

                html = self._ensure_ai_wrapper(html)
                css = self._ensure_rich_css(css)

                return {
                    'summary': summary,
                    'html': html,
                    'css': css,
                }
            except Exception as exc:
                last_error = exc
                if not self._is_retryable_model_error(exc):
                    break

        if last_error is None:
            raise GeminiHTMLDesignError('Gemini HTML generation failed.')

        message = str(last_error)
        if self._is_retryable_model_error(last_error):
            raise GeminiHTMLDesignError(
                'Gemini quota is exhausted for configured models. '
                'Update GEMINI_MODEL or GEMINI_FALLBACK_MODELS.'
            )

        raise GeminiHTMLDesignError(message or 'Gemini HTML generation failed.')

    def _call_gemini(self, prompt: str, model_name: str) -> Dict[str, Any]:
        response_schema = types.Schema(
            type=types.Type.OBJECT,
            properties={
                'summary': types.Schema(type=types.Type.STRING),
                'html': types.Schema(type=types.Type.STRING),
                'css': types.Schema(type=types.Type.STRING),
            },
        )

        config_kwargs = {
            'response_mime_type': 'application/json',
            'response_schema': response_schema,
        }
        if 'pro' in model_name:
            config_kwargs['thinking_config'] = types.ThinkingConfig(thinking_level='HIGH')

        response = self.client.models.generate_content(
            model=model_name,
            contents=[types.Content(role='user', parts=[types.Part.from_text(text=prompt)])],
            config=types.GenerateContentConfig(**config_kwargs),
        )

        if not response.text:
            raise GeminiHTMLDesignError('Gemini returned an empty response.')

        try:
            return json.loads(response.text)
        except Exception:
            match = re.search(r'\{.*\}', response.text, re.DOTALL)
            if not match:
                raise GeminiHTMLDesignError('Gemini response did not contain valid JSON.')
            return json.loads(match.group(0))

    def _build_prompt(self, profile, prompt: str) -> str:
        design_brief = self._build_design_brief(profile, prompt)

        return f"""
    Create a unique bio page design as plain HTML and CSS (NO JavaScript). This must look production-ready.

    Design mission:
    {design_brief}

Strict requirements:
- Output valid JSON only.
- JSON keys: summary, html, css.
- html must be body markup only (no html/head/body/script/style tags).
- html root must be exactly one wrapper: <div class="ai-page">...</div>.
- css must style the provided html only and all selectors must be scoped to .ai-page.
    - Build a professional corporate-grade UI system, not a toy landing page.
    - CSS cannot be empty. Return rich CSS with layout + spacing + typography + visual style.
- Include at least 10 CSS rule blocks and include responsive rules for mobile.
    - Use a mobile-first approach.
    - Include at least two breakpoints (tablet and desktop).
    - Use fluid typography and spacing (clamp/min/max where appropriate).
    - Ensure touch targets and navigation remain usable on narrow screens.
    - Avoid horizontal overflow and ensure all media are responsive.
- Include styles for headings, paragraph text, buttons/links, cards/sections, and images.
- Make it highly unique, visually distinct, and based on the user prompt + bio data.
- Include at least one clear call-to-action link.
- Keep external assets optional and safe; no external scripts.
- Do not include explanations, markdown fences, comments, or extra keys.

Profile data:
- username: {profile.user.username}
- title: {profile.title}
- bio: {profile.bio}
- avatar_url: {profile.avatar_url}

User prompt:
{prompt.strip()}
""".strip()

    def _build_design_brief(self, profile, prompt: str) -> str:
        bio_text = (profile.bio or '').strip()
        title_text = (profile.title or '').strip()
        prompt_text = (prompt or '').strip()

        role_hint = self._infer_role_hint(title_text, bio_text)
        audience_hint = self._infer_audience_hint(bio_text)

        if len(prompt_text.split()) < 6:
            prompt_quality_hint = (
                "User prompt is brief or vague. Infer intent automatically and prioritize clarity, trust, and conversion."
            )
        else:
            prompt_quality_hint = "Respect user prompt while preserving readability, responsiveness, and professional structure."

        return (
            f"Create a premium {role_hint} profile page for {profile.user.username}. "
            f"Audience: {audience_hint}. "
            f"{prompt_quality_hint} "
            "Design must feel modern, reliable, and business-ready with clear information hierarchy and strong CTA placement."
        )

    def _infer_role_hint(self, title: str, bio: str) -> str:
        text = f"{title} {bio}".lower()
        if any(word in text for word in ['engineer', 'developer', 'software', 'tech', 'ai']):
            return 'technology professional'
        if any(word in text for word in ['designer', 'ui', 'ux', 'creative', 'brand']):
            return 'design professional'
        if any(word in text for word in ['coach', 'mentor', 'consultant', 'advisor']):
            return 'consulting professional'
        if any(word in text for word in ['founder', 'startup', 'ceo', 'business']):
            return 'business leader'
        if any(word in text for word in ['artist', 'music', 'creator', 'content', 'youtube']):
            return 'digital creator'
        return 'professional'

    def _infer_audience_hint(self, bio: str) -> str:
        text = (bio or '').lower()
        if any(word in text for word in ['b2b', 'enterprise', 'saas', 'startup']):
            return 'business and enterprise visitors'
        if any(word in text for word in ['students', 'learn', 'course', 'tutorial']):
            return 'learners and aspiring professionals'
        if any(word in text for word in ['clients', 'services', 'book', 'hire']):
            return 'potential clients looking to evaluate services'
        if any(word in text for word in ['community', 'fans', 'followers']):
            return 'community and followers'
        return 'new visitors discovering this profile'

    def _ensure_ai_wrapper(self, html: str) -> str:
        if 'class="ai-page"' in html or "class='ai-page'" in html:
            return html
        return f'<div class="ai-page">{html}</div>'

    def _sanitize_html(self, html: str) -> str:
        html = re.sub(r'<\s*/?\s*(script|style|iframe)[^>]*>', '', html, flags=re.IGNORECASE)
        html = re.sub(r'on[a-zA-Z]+\s*=\s*"[^"]*"', '', html)
        html = re.sub(r"on[a-zA-Z]+\s*=\s*'[^']*'", '', html)
        html = re.sub(r'on[a-zA-Z]+\s*=\s*[^\s>]+', '', html)
        return self.html_cleaner.clean(html)

    def _sanitize_css(self, css: str) -> str:
        css = re.sub(r'@import[^;]+;', '', css, flags=re.IGNORECASE)
        css = re.sub(r'url\s*\(\s*["\']?javascript:[^)]+\)', '', css, flags=re.IGNORECASE)
        css = re.sub(r'expression\s*\([^)]*\)', '', css, flags=re.IGNORECASE)
        return self.css_sanitizer.sanitize_css(css)

    def _ensure_rich_css(self, css: str) -> str:
        baseline = self._build_baseline_css()
        responsive_guard = self._build_responsive_guard_css()
        rule_count = css.count('{')
        if not css.strip() or rule_count < 6:
            return f"{baseline}\n{responsive_guard}\n{css}".strip()
        if '.ai-page' not in css:
            return f"{baseline}\n{responsive_guard}\n{css}".strip()
        return f"{css}\n{responsive_guard}".strip()

    def _build_baseline_css(self) -> str:
        return """
.ai-page {
    --bg: #0b1020;
    --surface: #131b2f;
    --surface-soft: #1a2440;
    --text: #e5ecff;
    --muted: #9aa9d5;
    --accent: #6d8cff;
    --accent-2: #44d4ff;
    min-height: 100vh;
    background: radial-gradient(1200px 500px at 10% -10%, #182748 0%, transparent 55%), var(--bg);
    color: var(--text);
    font-family: 'Segoe UI', system-ui, sans-serif;
    padding: 40px 20px;
}

.ai-page .container,
.ai-page main,
.ai-page section {
    max-width: 860px;
    margin: 0 auto;
}

.ai-page h1,
.ai-page h2,
.ai-page h3 {
    line-height: 1.1;
    letter-spacing: -0.02em;
    margin: 0 0 12px;
}

.ai-page p {
    color: var(--muted);
    line-height: 1.7;
    margin: 0 0 14px;
}

.ai-page .card,
.ai-page article,
.ai-page section {
    background: linear-gradient(160deg, var(--surface), var(--surface-soft));
    border: 1px solid #263459;
    border-radius: 24px;
    padding: 20px;
    box-shadow: 0 20px 40px rgba(4, 8, 20, 0.35);
}

.ai-page a,
.ai-page .btn,
.ai-page button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    text-decoration: none;
    background: linear-gradient(135deg, var(--accent), var(--accent-2));
    color: #071022;
    font-weight: 700;
    border-radius: 999px;
    padding: 12px 20px;
    border: 0;
}

.ai-page img {
    max-width: 100%;
    height: auto;
    border-radius: 18px;
    display: block;
}

@media (max-width: 768px) {
    .ai-page {
        padding: 26px 14px;
    }

    .ai-page h1 {
        font-size: clamp(1.7rem, 8vw, 2.4rem);
    }

    .ai-page .card,
    .ai-page article,
    .ai-page section {
        border-radius: 18px;
        padding: 14px;
    }
}
""".strip()

    def _build_responsive_guard_css(self) -> str:
        return """
.ai-page, .ai-page * {
    box-sizing: border-box;
}

.ai-page {
    width: 100%;
    overflow-x: hidden;
}

.ai-page img,
.ai-page video,
.ai-page iframe,
.ai-page svg,
.ai-page canvas {
    max-width: 100%;
    height: auto;
}

.ai-page .container,
.ai-page main,
.ai-page section,
.ai-page article,
.ai-page header,
.ai-page footer,
.ai-page nav {
    width: min(100%, 1120px);
}

.ai-page a,
.ai-page button,
.ai-page [role="button"] {
    min-height: 44px;
}

@media (max-width: 1024px) {
    .ai-page {
        padding-inline: clamp(12px, 3vw, 24px);
    }
}

@media (max-width: 768px) {
    .ai-page {
        padding-inline: clamp(10px, 4vw, 16px);
    }

    .ai-page h1,
    .ai-page h2,
    .ai-page h3 {
        line-height: 1.2;
    }

    .ai-page .grid,
    .ai-page [class*="grid"] {
        grid-template-columns: 1fr !important;
    }

    .ai-page .row,
    .ai-page [class*="row"],
    .ai-page .flex,
    .ai-page [class*="flex"] {
        flex-wrap: wrap;
    }
}
""".strip()

    def _build_model_candidates(self) -> list[str]:
        candidates = [self.model]
        candidates.extend(getattr(settings, 'GEMINI_FALLBACK_MODELS', []))
        return [candidate for candidate in dict.fromkeys(candidates) if candidate]

    def _is_retryable_model_error(self, exc: Exception) -> bool:
        message = str(exc).lower()
        return (
            'resource_exhausted' in message
            or 'quota' in message
            or '429' in message
            or '503' in message
            or 'unavailable' in message
            or 'deadline exceeded' in message
            or 'timed out' in message
        )
