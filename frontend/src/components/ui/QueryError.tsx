import { errorMessage } from "@/lib/api/errors";
import { Button } from "./Button";
import { Card } from "./Card";

/** Inline load failure with a retry (polling also retries on its own). */
export function QueryError({
  error,
  onRetry,
  className,
}: {
  error: unknown;
  onRetry: () => void;
  className?: string;
}) {
  return (
    <Card className={className} role="alert">
      <p className="text-muted">{errorMessage(error)}</p>
      <Button variant="ghost" size="sm" className="mt-3" onClick={onRetry}>
        Try again
      </Button>
    </Card>
  );
}
