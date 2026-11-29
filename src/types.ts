/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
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
  line?: number;
  label?: string;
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
  line?: number;
}

export interface DiscordMessageBlock {
  id: string;
  label: string;
  line: number;
  endLine?: number;
  kind?: 'embed' | 'message' | 'component';
  content?: string;
  embeds: DiscordEmbed[];
  components: DiscordComponent[];
  files: DiscordAttachment[];
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  message: string;
  blockId?: string;
  line?: number;
}

export interface ParsedPreview {
  messages: DiscordMessageBlock[];
  embeds: DiscordEmbed[];
  components: DiscordComponent[];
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
  focusedBlockId: string | null;
  files: FilePreviewItem[];
}