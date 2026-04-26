import json
import hashlib
import re
from typing import Any, Dict

from django.conf import settings
from google import genai
from google.genai import types


ALLOWED_BLOCK_TYPES = {"link", "text", "image", "video", "header", "separator", "socials"}
DEFAULT_STYLES = {
    "backgroundColor": "",
    "textColor": "",
    "borderRadius": "24px",
    "textAlign": "center",
}

STYLE_SETS = {
    "midnight-electric": {
        "body_bg": "#09090b",
        "body_text": "#fafafa",
        "surface": "#111827",
        "surface_alt": "#1f2937",
        "accent": "#818cf8",
        "accent_text": "#ffffff",
        "divider": "#27272a",
        "radius": "28px",
    },
    "paper-editorial": {
        "body_bg": "#f8fafc",
        "body_text": "#0f172a",
        "surface": "#ffffff",
        "surface_alt": "#eef2ff",
        "accent": "#4f46e5",
        "accent_text": "#ffffff",
        "divider": "#e2e8f0",
        "radius": "32px",
    },
    "sunset-pop": {
        "body_bg": "#fff7ed",
        "body_text": "#431407",
        "surface": "#ffedd5",
        "surface_alt": "#fed7aa",
        "accent": "#ea580c",
        "accent_text": "#ffffff",
        "divider": "#fdba74",
        "radius": "30px",
    },
    "neo-lime": {
        "body_bg": "#f7fee7",
        "body_text": "#1a2e05",
        "surface": "#ecfccb",
        "surface_alt": "#d9f99d",
        "accent": "#65a30d",
        "accent_text": "#ffffff",
        "divider": "#bef264",
        "radius": "24px",
    },
    "deep-ocean": {
        "body_bg": "#020617",
        "body_text": "#e2e8f0",
        "surface": "#0f172a",
        "surface_alt": "#1e293b",
        "accent": "#38bdf8",
        "accent_text": "#ffffff",
        "divider": "#334155",
        "radius": "34px",
    },
}


class GeminiDesignError(RuntimeError):
    pass


class GeminiDesignGenerator:
    def __init__(self, api_key: str | None = None, model: str | None = None, timeout: int | None = None):
        self.api_key = api_key or settings.GEMINI_API_KEY
        self.model = model or settings.GEMINI_MODEL
        self.timeout = timeout or settings.GEMINI_TIMEOUT
        self.client = genai.Client(api_key=self.api_key) if self.api_key else None
        self.model_candidates = self._build_model_candidates()

    def generate(self, profile, prompt: str) -> Dict[str, Any]:
        if not self.api_key:
            raise GeminiDesignError("GEMINI_API_KEY is not configured.")
        if self.client is None:
            raise GeminiDesignError("GEMINI client could not be initialized.")

        user_prompt = self._build_prompt(profile, prompt)
        last_error: Exception | None = None

        for model_name in self.model_candidates:
            try:
                payload = self._call_gemini(user_prompt, model_name)
                return self._normalize_payload(payload, profile)
            except Exception as exc:
                last_error = exc
                if not self._is_retryable_model_error(exc):
                    break

        if last_error is None:
            raise GeminiDesignError("Gemini generation failed.")

        raise GeminiDesignError(self._format_error_message(last_error))

    def _call_gemini(self, prompt: str, model_name: str) -> Dict[str, Any]:
        contents = [
            types.Content(
                role="user",
                parts=[types.Part.from_text(text=prompt)],
            ),
        ]
        response_schema = self._build_response_schema()
        generate_content_config = self._build_generate_content_config(model_name, response_schema)

        response = self.client.models.generate_content(
            model=model_name,
            contents=contents,
            config=generate_content_config,
        )

        if not response.text:
            raise GeminiDesignError("Gemini returned an empty response.")

        return self._parse_json(response.text)

    def _build_model_candidates(self) -> list[str]:
        candidates = [self.model]
        candidates.extend(getattr(settings, 'GEMINI_FALLBACK_MODELS', []))
        return [candidate for candidate in dict.fromkeys(candidates) if candidate]

    def _is_retryable_model_error(self, exc: Exception) -> bool:
        message = str(exc).lower()
        return 'resource_exhausted' in message or 'quota' in message or '429' in message

    def _format_error_message(self, exc: Exception) -> str:
        message = str(exc)
        if self._is_retryable_model_error(exc):
            return (
                "Gemini quota is exhausted for the configured models. "
                "Update GEMINI_MODEL or GEMINI_FALLBACK_MODELS to a model with available quota."
            )
        return message or "Gemini generation failed."

    def _build_response_schema(self):
        return types.Schema(
            type=types.Type.OBJECT,
            properties={
                "summary": types.Schema(type=types.Type.STRING),
                "profile": types.Schema(
                    type=types.Type.OBJECT,
                    properties={
                        "title": types.Schema(type=types.Type.STRING),
                        "bio": types.Schema(type=types.Type.STRING),
                        "avatar_url": types.Schema(type=types.Type.STRING),
                        "theme": types.Schema(type=types.Type.STRING),
                    },
                ),
                "blocks": types.Schema(
                    type=types.Type.ARRAY,
                    items=types.Schema(
                        type=types.Type.OBJECT,
                        properties={
                            "block_type": types.Schema(type=types.Type.STRING),
                            "order": types.Schema(type=types.Type.INTEGER),
                            "content": types.Schema(type=types.Type.OBJECT),
                        },
                    ),
                ),
            },
        )

    def _build_generate_content_config(self, model_name: str, response_schema):
        config_kwargs = {
            "response_mime_type": "application/json",
            "response_schema": response_schema,
        }

        if 'pro' in model_name:
            config_kwargs['thinking_config'] = types.ThinkingConfig(thinking_level="HIGH")

        return types.GenerateContentConfig(**config_kwargs)

    def _build_prompt(self, profile, prompt: str) -> str:
        blocks = [
            {
                "block_type": block.block_type,
                "order": block.order,
                "content": block.content,
            }
            for block in profile.blocks.all()
        ]

        return f"""
You are an expert brand designer for a bio-link page.
Create a fresh, premium, visually distinct design based on the user's current bio data and the user prompt.

Rules:
- Return JSON only.
- Do not invent personal facts.
- Keep the response compact and valid JSON.
- Theme must be either "light" or "dark".
- Generate 3 to 6 blocks.
- Use only these block types: link, text, image, video, header, separator, socials.
- Each block must include a "content" object and a numeric "order".
- Include a "summary" string explaining the design direction in one sentence.

Return this shape:
{{
  "summary": "...",
  "profile": {{
    "title": "...",
    "bio": "...",
    "avatar_url": "...",
    "theme": "light or dark"
  }},
  "blocks": [
    {{
      "block_type": "header",
      "order": 0,
      "content": {{
        "text": "...",
        "styles": {{
          "backgroundColor": "",
          "textColor": "",
          "borderRadius": "24px",
          "textAlign": "center"
        }}
      }}
    }}
  ]
}}

Current profile:
{json.dumps({
    "username": profile.user.username,
    "title": profile.title,
    "bio": profile.bio,
    "avatar_url": profile.avatar_url,
    "theme": profile.theme,
}, ensure_ascii=True)}

Current blocks:
{json.dumps(blocks, ensure_ascii=True)}

User prompt:
{prompt.strip()}
""".strip()

    def _parse_json(self, raw_text: str) -> Dict[str, Any]:
        raw_text = raw_text.strip()
        try:
            return json.loads(raw_text)
        except json.JSONDecodeError:
            match = re.search(r"\{.*\}", raw_text, re.DOTALL)
            if not match:
                raise GeminiDesignError("Gemini response did not contain valid JSON.")
            return json.loads(match.group(0))

    def _normalize_payload(self, payload: Dict[str, Any], profile) -> Dict[str, Any]:
        profile_data = payload.get("profile") or {}
        blocks = payload.get("blocks") or []
        prompt_seed = self._style_seed(profile.user.username, profile.title, profile.bio, profile.theme, payload.get("summary", ""))
        style_set_name = self._choose_style_set(prompt_seed, payload.get("summary", ""))
        style_set = STYLE_SETS[style_set_name]

        normalized_blocks = [
            self._normalize_block(block, index, style_set, profile.theme)
            for index, block in enumerate(blocks[:6])
            if isinstance(block, dict)
        ]

        if len(normalized_blocks) < 3:
            normalized_blocks.extend(
                self._build_fallback_blocks(profile, style_set, start_order=len(normalized_blocks))
            )
            normalized_blocks = normalized_blocks[:6]

        if not normalized_blocks:
            normalized_blocks = [
                {
                    "block_type": "header",
                    "order": 0,
                    "content": {
                        "text": profile.title or profile.user.username,
                        "styles": DEFAULT_STYLES,
                    },
                }
            ]

        theme = profile_data.get("theme", profile.theme)
        if theme not in {"light", "dark"}:
            theme = profile.theme or "light"
        if theme == profile.theme:
            theme = "dark" if profile.theme == "light" else "light"

        return {
            "summary": str(payload.get("summary", ""))[:240],
            "profile": {
                "title": str(profile_data.get("title", profile.title or "")).strip(),
                "bio": str(profile_data.get("bio", profile.bio or "")).strip(),
                "avatar_url": self._string_or_empty(profile_data.get("avatar_url", profile.avatar_url)),
                "theme": theme,
            },
            "blocks": normalized_blocks,
        }

    def _build_fallback_blocks(self, profile, style_set: Dict[str, str], start_order: int) -> list[Dict[str, Any]]:
        fallback_blocks = []

        if start_order == 0:
            fallback_blocks.append(
                {
                    "block_type": "header",
                    "order": 0,
                    "content": {
                        "text": profile.title or profile.user.username,
                        "styles": {
                            "backgroundColor": "",
                            "textColor": style_set["accent"],
                            "borderRadius": "0px",
                            "textAlign": "center",
                        },
                    },
                }
            )
            start_order = 1

        if start_order <= 1:
            fallback_blocks.append(
                {
                    "block_type": "text",
                    "order": start_order,
                    "content": {
                        "text": profile.bio or "A curated bio page powered by Gemini.",
                        "styles": {
                            "backgroundColor": style_set["surface"],
                            "textColor": style_set["body_text"],
                            "borderRadius": style_set["radius"],
                            "textAlign": "center",
                        },
                    },
                }
            )
            start_order += 1

        if start_order <= 2:
            fallback_blocks.append(
                {
                    "block_type": "link",
                    "order": start_order,
                    "content": {
                        "label": "Open Live Profile",
                        "url": f"http://{profile.user.username}.localhost:3000",
                        "styles": {
                            "backgroundColor": style_set["accent"],
                            "textColor": style_set["accent_text"],
                            "borderRadius": "999px",
                            "textAlign": "center",
                        },
                    },
                }
            )

        return fallback_blocks

    def _normalize_block(self, block: Dict[str, Any], fallback_order: int, style_set: Dict[str, str], current_theme: str) -> Dict[str, Any]:
        block_type = str(block.get("block_type", "text"))
        if block_type not in ALLOWED_BLOCK_TYPES:
            block_type = "text"

        content = block.get("content")
        if not isinstance(content, dict):
            content = {}

        styles = content.get("styles") if isinstance(content.get("styles"), dict) else {}
        normalized_styles = self._build_block_styles(block_type, styles, style_set, fallback_order, current_theme)

        normalized_content = {**content, "styles": normalized_styles}
        return {
            "block_type": block_type,
            "order": self._safe_int(block.get("order", fallback_order), fallback_order),
            "content": normalized_content,
        }

    def _build_block_styles(self, block_type: str, styles: Dict[str, Any], style_set: Dict[str, str], index: int, current_theme: str) -> Dict[str, str]:
        base_radius = self._sanitize_radius(styles.get("borderRadius", style_set["radius"]))
        style_map = {
            "backgroundColor": self._sanitize_color(styles.get("backgroundColor", "")),
            "textColor": self._sanitize_color(styles.get("textColor", "")),
            "borderRadius": base_radius,
            "textAlign": self._sanitize_text_align(styles.get("textAlign", DEFAULT_STYLES["textAlign"])),
        }

        if not style_map["textColor"]:
            style_map["textColor"] = style_set["body_text"]

        if block_type == "header":
            style_map["backgroundColor"] = ""
            style_map["textColor"] = style_set["accent"]
            style_map["borderRadius"] = "0px"
        elif block_type == "link":
            style_map["backgroundColor"] = style_map["backgroundColor"] or style_set["accent"]
            style_map["textColor"] = style_map["textColor"] or style_set["accent_text"]
            style_map["borderRadius"] = style_map["borderRadius"] or "999px"
        elif block_type == "text":
            style_map["backgroundColor"] = style_map["backgroundColor"] or style_set["surface"]
            style_map["textColor"] = style_map["textColor"] or style_set["body_text"]
            style_map["borderRadius"] = style_map["borderRadius"] or style_set["radius"]
        elif block_type == "image":
            style_map["backgroundColor"] = style_map["backgroundColor"] or style_set["surface_alt"]
            style_map["textColor"] = style_map["textColor"] or style_set["body_text"]
            style_map["borderRadius"] = style_map["borderRadius"] or "36px"
        elif block_type == "video":
            style_map["backgroundColor"] = style_map["backgroundColor"] or "#000000"
            style_map["textColor"] = style_map["textColor"] or "#ffffff"
            style_map["borderRadius"] = style_map["borderRadius"] or "30px"
        elif block_type == "separator":
            style_map["backgroundColor"] = style_map["backgroundColor"] or style_set["divider"]
            style_map["textColor"] = style_set["divider"]
            style_map["borderRadius"] = "999px"
        elif block_type == "socials":
            style_map["backgroundColor"] = style_map["backgroundColor"] or style_set["surface_alt"]
            style_map["textColor"] = style_map["textColor"] or style_set["accent"]
            style_map["borderRadius"] = style_map["borderRadius"] or "24px"

        if not style_map["backgroundColor"]:
            if current_theme == "dark":
                style_map["backgroundColor"] = style_set["surface"]
            else:
                style_map["backgroundColor"] = style_set["surface_alt"] if index % 2 else style_set["surface"]

        if block_type == "link" and index % 2 == 1:
            style_map["backgroundColor"] = style_set["surface_alt"]
            style_map["textColor"] = style_set["accent"]

        return style_map

    def _sanitize_color(self, value: Any) -> str:
        if not isinstance(value, str):
            return ""
        candidate = value.strip()
        if not candidate:
            return ""
        if re.fullmatch(r"#[0-9a-fA-F]{3,8}", candidate):
            return candidate
        if re.fullmatch(r"(rgb|rgba|hsl|hsla)\([^\)]*\)", candidate):
            return candidate
        if re.fullmatch(r"[a-zA-Z]+", candidate):
            return candidate
        return ""

    def _sanitize_radius(self, value: Any) -> str:
        if not isinstance(value, str):
            return DEFAULT_STYLES["borderRadius"]
        candidate = value.strip()
        if re.fullmatch(r"\d+(px|rem|em|%)", candidate):
            return candidate
        if candidate in {"0", "0px", "12px", "16px", "20px", "24px", "32px", "99px"}:
            return candidate
        return DEFAULT_STYLES["borderRadius"]

    def _sanitize_text_align(self, value: Any) -> str:
        if value in {"left", "center", "right", "justify"}:
            return value
        return DEFAULT_STYLES["textAlign"]

    def _style_seed(self, *parts: Any) -> int:
        seed_text = "|".join(str(part or "") for part in parts)
        return int(hashlib.sha256(seed_text.encode("utf-8")).hexdigest(), 16)

    def _choose_style_set(self, seed: int, summary: Any) -> str:
        summary_text = str(summary).lower()
        if any(keyword in summary_text for keyword in ("editorial", "magazine", "luxury", "minimal")):
            return "paper-editorial"
        if any(keyword in summary_text for keyword in ("neon", "electric", "glow", "cyber", "vibrant")):
            return "midnight-electric"
        if any(keyword in summary_text for keyword in ("sunset", "warm", "amber", "orange", "creative")):
            return "sunset-pop"
        if any(keyword in summary_text for keyword in ("ocean", "calm", "clean", "deep", "cool")):
            return "deep-ocean"
        if any(keyword in summary_text for keyword in ("nature", "fresh", "lime", "bright")):
            return "neo-lime"

        style_names = list(STYLE_SETS.keys())
        return style_names[seed % len(style_names)]

    def _safe_int(self, value: Any, fallback: int) -> int:
        try:
            return int(value)
        except (TypeError, ValueError):
            return fallback

    def _string_or_empty(self, value: Any) -> str:
        return value if isinstance(value, str) else ""