// src/i18n.ts
import { SupportedLocale } from './types';

export function resolveLocale(vscodeLanguage: string): SupportedLocale {
  return vscodeLanguage.toLowerCase().startsWith('pt') ? 'pt-br' : 'en';
}

export interface UiDictionary {
  copyJson: string;
  copiedJson: string;
  focus: string;
  viewAll: string;
  line: string;
  allTabs: string;
  addTab: string;
  modalCancel: string;
  modalSubmit: string;
  modalTag: string;
  varSimulator: string;
  aiFill: string;
  aiGenerating: string;
  autoFill: string;
  clear: string;
  savePreset: string;
  loadPreset: string;
  emptyFile: string;
  emptyNoBlocks: string;
  chatPlaceholderPrefix: string;
  viewingAllPrefix: string;
}

export const UI_DICTIONARIES: Record<SupportedLocale, UiDictionary> = {
  'pt-br': {
    copyJson: 'Copiar JSON',
    copiedJson: 'Payload JSON copiado para a área de transferência.',
    focus: 'Focar',
    viewAll: 'Ver todos',
    line: 'Linha',
    allTabs: 'Todos',
    addTab: 'Adicionar',
    modalCancel: 'Cancelar',
    modalSubmit: 'Enviar',
    modalTag: 'MODAL',
    varSimulator: 'Simulador de Variáveis',
    aiFill: 'Preencher com IA',
    aiGenerating: 'Gerando...',
    autoFill: 'Preencher exemplos',
    clear: 'Limpar',
    savePreset: 'Salvar .json',
    loadPreset: 'Carregar .json',
    emptyFile:
      'Abra um arquivo suportado (.ts, .js, .py, .go, .cs, .java, .rs, .lua, .php, .kt, .cpp, .json, .yaml) para visualizar aqui.',
    emptyNoBlocks: 'Nenhum Embed, Component V2 ou Modal detectado em',
    chatPlaceholderPrefix: 'Conversar em #',
    viewingAllPrefix: 'Visualizando arquivos simultaneamente:',
  },
  en: {
    copyJson: 'Copy JSON',
    copiedJson: 'JSON payload copied to clipboard.',
    focus: 'Focus',
    viewAll: 'View all',
    line: 'Line',
    allTabs: 'All',
    addTab: 'Add',
    modalCancel: 'Cancel',
    modalSubmit: 'Submit',
    modalTag: 'MODAL',
    varSimulator: 'Variable Simulator',
    aiFill: 'Fill with AI',
    aiGenerating: 'Generating...',
    autoFill: 'Fill examples',
    clear: 'Clear',
    savePreset: 'Save .json',
    loadPreset: 'Load .json',
    emptyFile:
      'Open a supported file (.ts, .js, .py, .go, .cs, .java, .rs, .lua, .php, .kt, .cpp, .json, .yaml) to preview it here.',
    emptyNoBlocks: 'No Embed, Component V2, or Modal detected in',
    chatPlaceholderPrefix: 'Message #',
    viewingAllPrefix: 'Viewing files simultaneously:',
  },
};