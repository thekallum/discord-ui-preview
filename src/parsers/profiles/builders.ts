// src/parsers/profiles/builders.ts
import { BuilderKind } from '../discordMapper';
import { ScanOptions } from '../shared';

export interface ConstructorPattern {
  kind: BuilderKind;
  regex: RegExp;
  defaultStyle?: number;
  defaultComponentType?: number;
  positionalArgs?: string[];
}

export interface BuilderProfile {
  id: string;
  scanOptions: ScanOptions;
  constPatterns: RegExp[];
  constructors: ConstructorPattern[];
  supportsObjectInitializer?: boolean;
  supportsVariableMutations?: boolean;
}

export const BUILDER_PROFILES: Record<'java' | 'csharp' | 'rust' | 'cpp' | 'kotlin', BuilderProfile> = {
  java: {
    id: 'java',
    scanOptions: { slashComments: true, tripleQuotes: true },
    constPatterns: [
      /\b(?:final\s+)?(?:String|int|long|boolean|var)\s+([A-Za-z_]\w*)\s*=\s*([^;\n]+);/g,
    ],
    supportsVariableMutations: true,
    constructors: [
      { kind: 'embed', regex: /\bnew\s+EmbedBuilder\b/g },
      { kind: 'button', regex: /\bButton\.primary\b/g, defaultStyle: 1, positionalArgs: ['customId', 'label'] },
      { kind: 'button', regex: /\bButton\.secondary\b/g, defaultStyle: 2, positionalArgs: ['customId', 'label'] },
      { kind: 'button', regex: /\bButton\.success\b/g, defaultStyle: 3, positionalArgs: ['customId', 'label'] },
      { kind: 'button', regex: /\bButton\.danger\b/g, defaultStyle: 4, positionalArgs: ['customId', 'label'] },
      { kind: 'button', regex: /\bButton\.link\b/g, defaultStyle: 5, positionalArgs: ['url', 'label'] },
      { kind: 'button', regex: /\bButton\.premium\b/g, defaultStyle: 6, positionalArgs: ['skuId'] },
      { kind: 'select', regex: /\bStringSelectMenu\.create\b/g, defaultComponentType: 3, positionalArgs: ['customId'] },
      { kind: 'textInput', regex: /\bTextInput\.create\b/g, positionalArgs: ['customId', 'label', 'style'] },
      { kind: 'modal', regex: /\bModal\.create\b/g, positionalArgs: ['customId', 'title'] },
      { kind: 'actionRow', regex: /\bActionRow\.of\b/g },
      { kind: 'collapsible', regex: /\bCollapsible\.of\b/g },
      { kind: 'overflowMenu', regex: /\bOverflowMenu\.of\b/g },
      { kind: 'colorPicker', regex: /\bColorPicker\.create\b/g, positionalArgs: ['customId'] },
    ],
  },

  csharp: {
    id: 'csharp',
    scanOptions: { slashComments: true, tripleQuotes: true },
    constPatterns: [
      /\b(?:const|readonly|var|string|int|bool)\s+([A-Za-z_]\w*)\s*=\s*([^;\n]+);/g,
    ],
    supportsObjectInitializer: true,
    supportsVariableMutations: true,
    constructors: [
      { kind: 'embed', regex: /\bnew\s+(?:Discord)?EmbedBuilder\b/g },
      {
        kind: 'button',
        regex: /\bnew\s+(?:Discord)?ButtonBuilder\b/g,
        positionalArgs: ['label', 'customId', 'style'],
      },
      { kind: 'select', regex: /\bnew\s+SelectMenuBuilder\b/g, defaultComponentType: 3 },
      { kind: 'textInput', regex: /\bnew\s+TextInputBuilder\b/g },
      { kind: 'modal', regex: /\bnew\s+ModalBuilder\b/g },
      { kind: 'actionRow', regex: /\bnew\s+(?:ActionRowBuilder|ComponentBuilder)\b/g },
      { kind: 'container', regex: /\bnew\s+ContainerBuilder\b/g },
      { kind: 'textDisplay', regex: /\bnew\s+TextDisplayBuilder\b/g, positionalArgs: ['content'] },
      { kind: 'thumbnail', regex: /\bnew\s+ThumbnailBuilder\b/g, positionalArgs: ['url'] },
      { kind: 'separator', regex: /\bnew\s+SeparatorBuilder\b/g },
      { kind: 'mediaGallery', regex: /\bnew\s+MediaGalleryBuilder\b/g },
      { kind: 'label', regex: /\bnew\s+LabelBuilder\b/g, positionalArgs: ['label'] },
      { kind: 'collapsible', regex: /\bnew\s+CollapsibleBuilder\b/g },
      { kind: 'overflowMenu', regex: /\bnew\s+OverflowMenuBuilder\b/g },
      { kind: 'menuActionItem', regex: /\bnew\s+MenuActionItemBuilder\b/g, positionalArgs: ['label', 'customId'] },
      { kind: 'colorPicker', regex: /\bnew\s+ColorPickerBuilder\b/g, positionalArgs: ['customId'] },
    ],
  },

  rust: {
    id: 'rust',
    scanOptions: { slashComments: true },
    constPatterns: [
      /\b(?:const|let(?:\s+mut)?)\s+([A-Za-z_]\w*)(?:\s*:\s*[^=]+)?\s*=\s*([^;\n]+);/g,
    ],
    supportsVariableMutations: true,
    constructors: [
      { kind: 'embed', regex: /\b(?:CreateEmbed|EmbedBuilder)::new\b/g },
      { kind: 'button', regex: /\bCreateButton::new_link\b/g, defaultStyle: 5, positionalArgs: ['url'] },
      { kind: 'button', regex: /\bCreateButton::new_premium\b/g, defaultStyle: 6, positionalArgs: ['skuId'] },
      { kind: 'button', regex: /\bCreateButton::new\b/g, defaultStyle: 1, positionalArgs: ['customId'] },
      { kind: 'select', regex: /\bCreateSelectMenu::new\b/g, defaultComponentType: 3, positionalArgs: ['customId'] },
      { kind: 'textInput', regex: /\bCreateInputText::new\b/g, positionalArgs: ['style', 'label', 'customId'] },
      { kind: 'modal', regex: /\bCreateModal::new\b/g, positionalArgs: ['customId', 'title'] },
      { kind: 'actionRow', regex: /\bCreateActionRow::(?:Buttons|SelectMenu|InputText)\b/g },
      { kind: 'collapsible', regex: /\bCreateCollapsible::new\b/g },
      { kind: 'overflowMenu', regex: /\bCreateOverflowMenu::new\b/g },
      { kind: 'colorPicker', regex: /\bCreateColorPicker::new\b/g, positionalArgs: ['customId'] },
    ],
  },

  cpp: {
    id: 'cpp',
    scanOptions: { slashComments: true },
    constPatterns: [
      /\b(?:constexpr|const|auto|std::string|int|uint32_t|bool)\s+([A-Za-z_]\w*)\s*=\s*([^;\n]+);/g,
    ],
    supportsVariableMutations: true,
    constructors: [
      { kind: 'embed', regex: /\bdpp::embed\b(?=\s*\()/g },
      { kind: 'button', regex: /\bdpp::component\b(?=\s*\()/g, defaultComponentType: 2 },
      { kind: 'modal', regex: /\bdpp::interaction_modal_response\b(?=\s*\()/g, positionalArgs: ['customId', 'title'] },
    ],
  },

  kotlin: {
    id: 'kotlin',
    scanOptions: { slashComments: true, tripleQuotes: true },
    constPatterns: [
      /\b(?:const\s+)?(?:val|var)\s+([A-Za-z_]\w*)(?:\s*:\s*[^=]+)?\s*=\s*([^\n]+)$/gm,
    ],
    supportsVariableMutations: true,
    constructors: [
      { kind: 'embed', regex: /\bEmbedBuilder\b(?=\s*\()/g },
      { kind: 'button', regex: /\bButton\.primary\b/g, defaultStyle: 1, positionalArgs: ['customId', 'label'] },
      { kind: 'button', regex: /\bButton\.secondary\b/g, defaultStyle: 2, positionalArgs: ['customId', 'label'] },
      { kind: 'button', regex: /\bButton\.success\b/g, defaultStyle: 3, positionalArgs: ['customId', 'label'] },
      { kind: 'button', regex: /\bButton\.danger\b/g, defaultStyle: 4, positionalArgs: ['customId', 'label'] },
      { kind: 'button', regex: /\bButton\.link\b/g, defaultStyle: 5, positionalArgs: ['url', 'label'] },
      { kind: 'button', regex: /\bButton\.premium\b/g, defaultStyle: 6, positionalArgs: ['skuId'] },
      { kind: 'select', regex: /\bStringSelectMenu\.create\b/g, defaultComponentType: 3, positionalArgs: ['customId'] },
      { kind: 'textInput', regex: /\bTextInput\.create\b/g, positionalArgs: ['customId', 'label', 'style'] },
      { kind: 'modal', regex: /\bModal\.create\b/g, positionalArgs: ['customId', 'title'] },
      { kind: 'actionRow', regex: /\bActionRow\.of\b/g },
    ],
  },
};