export type DesignTheme = 'light' | 'dark';

export type DesignTextAlign = 'left' | 'center' | 'right' | 'justify';

export type DesignBlockType = 'link' | 'text' | 'image' | 'video' | 'header' | 'separator' | 'socials';

export interface DesignBlockStyles {
  backgroundColor?: string;
  textColor?: string;
  borderRadius?: string;
  textAlign?: DesignTextAlign;
}

export interface DesignBlock {
  block_type: DesignBlockType;
  order: number;
  content: DesignBlockContent;
}

export interface DesignBlockContent {
  styles?: DesignBlockStyles;
  [key: string]: unknown;
}

export interface DesignProfilePatch {
  title: string;
  bio: string;
  avatar_url: string;
  theme: DesignTheme;
}

export interface GeneratedDesign {
  summary: string;
  profile: DesignProfilePatch;
  blocks: DesignBlock[];
}

export const DEFAULT_PROMPT =
  'Create a bold, modern bio page that feels personal, premium, and distinct. Use the bio to shape the mood, add a strong headline, and design a compact set of blocks that fit the creator.';

export function getBlockPreviewLabel(block: DesignBlock): string {
  const content = block.content as Record<string, unknown>;

  if (block.block_type === 'link') {
    return String(content.label || 'Link');
  }

  if (block.block_type === 'header') {
    return String(content.text || 'Header');
  }

  if (block.block_type === 'text') {
    const text = String(content.text || 'Text block');
    return text.length > 32 ? `${text.slice(0, 32)}...` : text;
  }

  if (block.block_type === 'image') {
    return String(content.caption || 'Image block');
  }

  if (block.block_type === 'video') {
    return 'Video block';
  }

  if (block.block_type === 'separator') {
    return 'Divider';
  }

  if (block.block_type === 'socials') {
    return 'Social links';
  }

  return block.block_type;
}