export const runtime = 'nodejs';

export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;

  const { getDatabase } = await import('./features/workflow/data');
  const cleanupTimer = setInterval(
    () => {
      try {
        getDatabase();
      } catch (error) {
        console.error('Sanitiser session cleanup failed.', error);
      }
    },
    5 * 60 * 1000,
  );
  cleanupTimer.unref();
}
