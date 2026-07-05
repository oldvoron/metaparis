declare module 'mapshaper' {
  export function runCommands(commands: string): Promise<void>
  const mapshaper: { runCommands: typeof runCommands }
  export default mapshaper
}
