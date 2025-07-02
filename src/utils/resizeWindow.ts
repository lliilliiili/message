export async function expandToChatroomSize() {
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const { LogicalSize } = await import('@tauri-apps/api/dpi');

    const win = getCurrentWindow();

    await win.setResizable(true);
    await win.setSize(new LogicalSize(1200, 800));
    await win.center();
    await win.setResizable(true);
  } catch (e) {
    console.warn(
      '[Tauri] expandToChatroomSize() skipped: not running in Tauri environment.'
    );
    console.debug(e);
  }
}
