import { fireEvent, render, screen } from "@testing-library/react";
import {
  QuestionFlow,
  type FlowStep,
} from "../../app/LMS/groups/[id]/components/QuestionFlow";

const step = (id: string, patch: Partial<FlowStep> = {}): FlowStep => ({
  id,
  label: id,
  title: `Question ${id}`,
  content: null,
  complete: false,
  ...patch,
});

describe("QuestionFlow", () => {
  it("lets Next through on an unanswered required step, with a reminder", () => {
    const onIndexChange = jest.fn();
    render(
      <QuestionFlow
        steps={[step("a", { missingHint: "Not scored yet" }), step("b"), step("c")]}
        index={0}
        onIndexChange={onIndexChange}
      />
    );

    expect(screen.getByText("Not scored yet")).toBeDefined();
    const next = screen.getByRole("button", { name: /Next/ });
    expect(next.hasAttribute("disabled")).toBe(false);
    fireEvent.click(next);
    expect(onIndexChange).toHaveBeenCalledWith(1);
  });

  it("drops the reminder once answered, and calls an optional step Skip", () => {
    const { rerender } = render(
      <QuestionFlow
        steps={[step("a", { missingHint: "Not scored yet", complete: true }), step("b")]}
        index={0}
        onIndexChange={() => {}}
      />
    );
    expect(screen.queryByText("Not scored yet")).toBeNull();

    rerender(
      <QuestionFlow
        steps={[step("a", { optional: true }), step("b")]}
        index={0}
        onIndexChange={() => {}}
      />
    );
    expect(screen.getByRole("button", { name: /Skip/ })).toBeDefined();
  });
});
