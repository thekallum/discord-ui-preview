// src/types.ts
export type VariableMap = Record<string, string>;
export type PreviewThemeSetting = 'auto' | 'dark' | 'light';
export type SupportedLocale = 'pt-br' | 'en';

export interface PreviewSettings {
  botName: string;
  botAvatarUrl: string;
  defaultTheme: PreviewThemeSetting;
  enableCodeLens: boolean;
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  message: string;
}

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
    name?: string;
    url?: string;
    icon_url?: string;
  };
  footer?: {
    text?: string;
    icon_url?: string;
  };
  thumbnail?: {
    url?: string;
  };
  image?: {
    url?: string;
  };
  fields?: DiscordEmbedField[];
}

export interface DiscordAttachment {
  name: string;
  url?: string;
  size?: string;
  spoiler?: boolean;
}

export interface DiscordSelectOption {
  label: string;
  value?: string;
  description?: string;
  emoji?: string | { name?: string; id?: string; animated?: boolean };
  default?: boolean;
}

export interface DiscordMediaGalleryItem {
  media: { url: string };
  description?: string;
  spoiler?: boolean;
}

export interface DiscordCollapsibleItem {
  label: string;
  description?: string;
  expanded?: boolean;
  components: DiscordComponent[];
}

export interface DiscordOverflowMenuGroup {
  label?: string;
  components: DiscordComponent[];
}

export interface DiscordComponent {
  type: number;
  // ActionRow / Container / Section
  components?: DiscordComponent[];
  accessory?: DiscordComponent;
  accent_color?: number | string;
  // Label (type 18)
  component?: DiscordComponent;
  description?: string;
  // Button (type 2) & MenuActionItem (type 26)
  style?: number;
  label?: string;
  emoji?: string | { name?: string; id?: string; animated?: boolean };
  custom_id?: string;
  sku_id?: string;
  url?: string;
  disabled?: boolean;
  // Select Menus (types 3, 5, 6, 7, 8) e TextInput (type 4)
  placeholder?: string;
  options?: DiscordSelectOption[];
  min_values?: number;
  max_values?: number;
  value?: string;
  required?: boolean;
  min_length?: number;
  max_length?: number;
  // ColorPicker (type 28)
  default?: number | string;
  // TextDisplay (type 10)
  content?: string;
  // Thumbnail (type 11)
  media?: { url: string };
  size?: number;
  // MediaGallery (type 12) e Collapsible (type 24)
  items?: Array<DiscordMediaGalleryItem | DiscordCollapsibleItem>;
  // OverflowMenu (type 25)
  groups?: DiscordOverflowMenuGroup[];
  // File (type 13)
  file?: { url: string };
  spoiler?: boolean;
  // Separator (type 14)
  divider?: boolean;
  spacing?: number;
}

export interface DiscordModal {
  title: string;
  custom_id?: string;
  components: DiscordComponent[];
}

export interface DiscordMessageBlock {
  id: string;
  label: string;
  line: number;
  content?: string;
  flags?: number;
  embeds: DiscordEmbed[];
  components: DiscordComponent[];
  files: DiscordAttachment[];
  modals?: DiscordModal[];
  placeholders?: string[];
}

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
  settings?: PreviewSettings;
  locale?: SupportedLocale;
}