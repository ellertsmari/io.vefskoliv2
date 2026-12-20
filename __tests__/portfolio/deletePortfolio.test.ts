import { Types } from "mongoose";
import { deletePortfolio } from "serverActions/portfolio/deletePortfolio";
import { requireSession } from "serverActions/groups/helpers";
import { Portfolio } from "models/portfolio";
jest.mock("serverActions/groups/helpers", () => ({ requireSession: jest.fn() }));
jest.mock("models/portfolio", () => ({ Portfolio: { deleteOne: jest.fn() } }));
const ownId = new Types.ObjectId();
const otherId = new Types.ObjectId();
beforeEach(() => jest.clearAllMocks());
test("deletes only the signed-in student's portfolio", async () => {
  jest.mocked(requireSession).mockResolvedValue({ user: { id: String(ownId) } } as Awaited<ReturnType<typeof requireSession>>);
  const records = new Set([String(ownId), String(otherId)]);
  jest.mocked(Portfolio.deleteOne).mockImplementation((filter) => { records.delete(String((filter as { studentId: Types.ObjectId }).studentId)); return Promise.resolve({ acknowledged: true, deletedCount: 1 }) as never; });
  expect((await deletePortfolio()).success).toBe(true);
  expect(Portfolio.deleteOne).toHaveBeenCalledWith({ studentId: ownId });
  expect(records.has(String(ownId))).toBe(false);
  expect(records.has(String(otherId))).toBe(true);
});
test("rejects signed-out deletion", async () => {
  jest.mocked(requireSession).mockResolvedValue(null);
  expect((await deletePortfolio()).success).toBe(false);
  expect(Portfolio.deleteOne).not.toHaveBeenCalled();
});
