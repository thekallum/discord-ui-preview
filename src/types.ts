// src/types.ts
export interface DiscordEmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

export interface DiscordEmbed {
  title?: string;
  description?: string;
  url?: string;
  color?: number | string;
  timestamp?: string | boolean;
  author?: {
    name: string;
    icon_url?: string;
    url?: string;
  };
  footer?: {
    text: string;
    icon_url?: string;
  };
  thumbnail?: {
    url: string;
  };
  image?: {
    url: string;
  };
  fields?: DiscordEmbedField[];
}

export interface DiscordComponent {
  type: number;
  style?: number;
  label?: string;
  emoji?: string | { name?: string; id?: string; animated?: boolean };
  custom_id?: string;
  url?: string;
  disabled?: boolean;
  content?: string;
  divider?: boolean;
  spacing?: number;
  accent_color?: number | string;
  spoiler?: boolean;
  media?: {
    url: string;
  };
  file?: {
    url: string;
  };
  components?: DiscordComponent[];
  accessory?: DiscordComponent;
}

export interface DiscordAttachment {
  name: string;
  url?: string;
  size?: string;
  spoiler?: boolean;
}

export interface DiscordMessageBlock {
  id: string;
  label: string;
  line: number;
  content?: string;
  embeds: DiscordEmbed[];
  components: DiscordComponent[];
  files: DiscordAttachment[];
  placeholders?: string[];
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  message: string;
}

export interface ParsedPreview {
  messages: DiscordMessageBlock[];
  embeds: DiscordEmbed[];
  components: DiscordComponent[];
  placeholders: string[];
  issues: ValidationIssue[];
}

export type VariableMap = Record<string, string>;

export interface FilePreviewItem {
  uri: string;
  fileName: string;
  relativePath: string;
  pinned: boolean;
  preview: ParsedPreview;
}

export interface PreviewWorkspacePayload {
  activeUri: string | null;
  focusedMessageId: string | null;
  variables: VariableMap;
  hasPresetFile: boolean;
  files: FilePreviewItem[];
}