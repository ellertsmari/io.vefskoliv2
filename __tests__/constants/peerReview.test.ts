import {
  REVIEW_QUALITY_BANDS,
  guideGradeForReviewAverage,
  reviewGradeOutcome,
  suggestReviewGrade,
} from "constants/peerReview";

const reviewOfLength = (length: number) => "a".repeat(length);

describe("guideGradeForReviewAverage", () => {
  it("is 5 for returning plus half the review average", () => {
    expect(guideGradeForReviewAverage(6)).toBe(8);
    expect(guideGradeForReviewAverage(5)).toBe(7.5);
    expect(guideGradeForReviewAverage(10)).toBe(10);
    expect(guideGradeForReviewAverage(1)).toBe(5.5);
  });
});

describe("reviewGradeOutcome", () => {
  it("tells the teacher the guide grade a review grade leads to", () => {
    // The case that started this: two reviews graded 6 are a guide grade of 8.
    expect(reviewGradeOutcome(6)).toBe(
      "Reviewer's guide grade: 8 (5 for returning + 3 for reviews), if their other review gets the same grade."
    );
    expect(reviewGradeOutcome(3)).toContain(
      "6.5 (5 for returning + 1.5 for reviews)"
    );
  });
});

describe("suggestReviewGrade", () => {
  it("starts a very short review in the rubric's bottom bands, not at 5", () => {
    expect(suggestReviewGrade("Great job!")).toBe(2);
    expect(suggestReviewGrade(reviewOfLength(49))).toBe(2);
    expect(suggestReviewGrade(reviewOfLength(50))).toBe(3);
    expect(suggestReviewGrade(reviewOfLength(100))).toBe(4);
    expect(suggestReviewGrade(reviewOfLength(199))).toBe(4);
  });

  it("goes up one grade per step of length and stops at 9", () => {
    expect(suggestReviewGrade(reviewOfLength(200))).toBe(5);
    expect(suggestReviewGrade(reviewOfLength(300))).toBe(6);
    expect(suggestReviewGrade(reviewOfLength(450))).toBe(7);
    expect(suggestReviewGrade(reviewOfLength(650))).toBe(8);
    expect(suggestReviewGrade(reviewOfLength(900))).toBe(9);
    expect(suggestReviewGrade(reviewOfLength(5000))).toBe(9);
  });

  it("does not count padding", () => {
    expect(suggestReviewGrade(`  ok  ${" ".repeat(400)}`)).toBe(2);
    expect(suggestReviewGrade("")).toBe(2);
  });

  it("always lands on a grade the rubric describes", () => {
    for (const length of [0, 10, 75, 150, 250, 400, 500, 700, 1000]) {
      const grade = suggestReviewGrade(reviewOfLength(length));
      expect(
        REVIEW_QUALITY_BANDS.some((b) => grade >= b.min && grade <= b.max)
      ).toBe(true);
    }
  });
});
