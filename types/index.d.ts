export type Block = { at: number; tool: string; rule: string; subject: string }

declare module 'claude-code' {
  interface PluginState {
    'safety-guard': { blocks: Shaped<Block[]> }
  }
}
