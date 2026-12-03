export default function HealthLoading() {
  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-screen flex-1 items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md">
        <p className="text-center text-muted-foreground">
          Checking system status...
        </p>
      </div>
    </main>
  );
}
