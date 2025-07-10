export async function expandToChatroomSize() {
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const { LogicalSize } = await import('@tauri-apps/api/dpi');

    const win = getCurrentWindow();

    await win.setResizable(true);
    await win.setSize(new LogicalSize(1200, 800));
    await win.center();
    // 最後的 setResizable(true) 是多餘的，且可能引發問題，因此移除
    // 如果需要固定大小，請取消註解下一行並設為 false
    // await win.setResizable(false);
  } catch (e) {
    console.warn(
      '[Tauri] expandToChatroomSize() skipped: not running in Tauri environment.'
    );
    console.debug(e);
  }
}
