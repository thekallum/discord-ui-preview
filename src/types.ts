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
  timestamp?: string;
  author?: { name: string; icon_url?: string };
  footer?: { text: string; icon_url?: string };
  thumbnail?: { url: string };
  image?: { url: string };
  fields?: DiscordEmbedField[];
}

export interface DiscordAttachment {
  name: string;
  url?: string;
  size?: string;
  spoiler?: boolean;
}

export interface DiscordComponent {
  type: number;
  // Button (type 2)
  style?: number;
  label?: string;
  emoji?: string | { name?: string };
  custom_id?: string;
  url?: string;
  disabled?: boolean;
  // TextDisplay (type 10)
  content?: string;
  // File (type 13)
  file?: { url: string };
  // Separator (type 14)
  divider?: boolean;
  spacing?: number;
  // Container (type 17)
  accent_color?: number | string;
  spoiler?: boolean;
  // Section (type 9)
  accessory?: DiscordComponent;
  // Thumbnail (type 11)
  media?: { url: string };
  // Container / ActionRow / Section children
  components?: DiscordComponent[];
}

export interface DiscordMessageBlock {
  id: string;
  label: string;
  line: number;
  content?: string;
  embeds: DiscordEmbed[];
  components: DiscordComponent[];
  files: DiscordAttachment[];
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  message: string;
}

export type VariableMap = Record<string, string>;

export interface ParsedPreview {
  messages: DiscordMessageBlock[];
  embeds: DiscordEmbed[];
  components: DiscordComponent[];
  placeholders: string[];
  issues: ValidationIssue[];
}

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