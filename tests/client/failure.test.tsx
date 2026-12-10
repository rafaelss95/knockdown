import { fireEvent, render, screen } from "@solidjs/testing-library";
import { expect, test, vi } from "vitest";
import { ApiCallError } from "#source/client/api/transport.ts";
import { copy } from "#source/client/copy.ts";
import { FailurePanel } from "#source/client/screens/failure.tsx";
import { ApiProblem } from "#source/contract/api.ts";

test("shows the matching failure and retries", async () => {
  render(() => <FailurePanel error={new Error("down")} onRetry={vi.fn<() => void>()} />);
  expect(screen.getByRole("heading", { name: copy.failedTitle })).toBeVisible();
  const retry = vi.fn<() => void>();
  render(() => <FailurePanel error={new ApiCallError([ApiProblem.FAILED])} onRetry={retry} />);
  const [firstRetry, secondRetry] = screen.getAllByRole("button", { name: copy.tryAgain });
  if (firstRetry != null) {
    fireEvent.click(firstRetry);
  }
  expect(retry.mock.calls.length).toBe(0);
  if (secondRetry != null) {
    fireEvent.click(secondRetry);
  }
  expect(retry.mock.calls.length).toBe(1);
  render(() => (
    <FailurePanel error={new ApiCallError([ApiProblem.MISSING])} onRetry={vi.fn<() => void>()} />
  ));
  await expect(
    screen.findByRole("heading", { name: copy.missingPageTitle }),
  ).resolves.toBeVisible();
  render(() => (
    <FailurePanel error={new ApiCallError([ApiProblem.SIGNED_OUT])} onRetry={vi.fn<() => void>()} />
  ));
  expect(screen.getByRole("heading", { name: copy.signInTitle })).toBeVisible();
});
