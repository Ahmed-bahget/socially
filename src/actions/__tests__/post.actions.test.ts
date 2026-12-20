/**
 * The rule that matters in this app: you can only delete your own post.
 *
 * The test mocks Prisma and the Clerk-to-user mapping, so it runs with no
 * database and no auth provider. It is the shape every other server action
 * check should follow.
 *
 * Needs a runner: vitest with the "server-only" module stubbed.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";

const deleteMock = vi.fn();
const findUniqueMock = vi.fn();

vi.mock("@/lib/prisma", () => ({
  default: {
    post: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
      delete: (...args: unknown[]) => deleteMock(...args),
    },
  },
}));

const getDbUserIdMock = vi.fn();
vi.mock("../user.actions", () => ({
  getDbUserId: () => getDbUserIdMock(),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { deletePost } = await import("../post.actions");

describe("deletePost", () => {
  beforeEach(() => {
    deleteMock.mockReset();
    findUniqueMock.mockReset();
    getDbUserIdMock.mockReset();
  });

  it("refuses when there is no signed-in user", async () => {
    getDbUserIdMock.mockResolvedValue(null);

    const result = await deletePost("post-1");

    expect(result).toEqual({ success: false, error: "User not authenticated" });
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it("refuses to delete someone else's post", async () => {
    getDbUserIdMock.mockResolvedValue("user-1");
    findUniqueMock.mockResolvedValue({ authorId: "user-2" });

    const result = await deletePost("post-1");

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/not authorized/i);
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it("deletes the caller's own post", async () => {
    getDbUserIdMock.mockResolvedValue("user-1");
    findUniqueMock.mockResolvedValue({ authorId: "user-1" });
    deleteMock.mockResolvedValue({ id: "post-1" });

    const result = await deletePost("post-1");

    expect(result).toEqual({ success: true });
    expect(deleteMock).toHaveBeenCalledWith({ where: { id: "post-1" } });
  });
});
