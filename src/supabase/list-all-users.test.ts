import { describe, it, expect, vi } from "vitest";
import { listAllUsers, type AdminUsersClient } from "./list-all-users";

type User = { id: string; email?: string | null };
const users = (n: number, offset = 0): User[] =>
  Array.from({ length: n }, (_, i) => ({ id: `u${offset + i}`, email: `u${offset + i}@x.test` }));

function client(pages: ({ users: User[] } | { error: string })[]) {
  const listUsers = vi.fn(async ({ page }: { page: number; perPage: number }) => {
    const entry = pages[page - 1] ?? { users: [] };
    return "error" in entry
      ? { data: { users: [] }, error: { message: entry.error } }
      : { data: entry, error: null };
  });
  return { listUsers, supabase: { auth: { admin: { listUsers } } } as AdminUsersClient };
}

describe("listAllUsers", () => {
  it("stops after a partial first page", async () => {
    const { supabase, listUsers } = client([{ users: users(3) }]);
    const result = await listAllUsers(supabase);
    expect(result.error).toBeNull();
    expect(result.data?.users).toHaveLength(3);
    expect(listUsers).toHaveBeenCalledTimes(1);
    expect(listUsers).toHaveBeenCalledWith({ page: 1, perPage: 1000 });
  });

  it("returns an empty list for no users", async () => {
    const { supabase } = client([{ users: [] }]);
    expect(await listAllUsers(supabase)).toEqual({ data: { users: [] }, error: null });
  });

  it("keeps paging while pages are full and stops on the partial one", async () => {
    const { supabase, listUsers } = client([
      { users: users(1000) },
      { users: users(1000, 1000) },
      { users: users(5, 2000) },
    ]);
    const result = await listAllUsers(supabase);
    expect(result.data?.users).toHaveLength(2005);
    expect(listUsers.mock.calls.map(([p]) => p.page)).toEqual([1, 2, 3]);
  });

  it("fetches one more page when the last page is exactly full", async () => {
    const { supabase, listUsers } = client([{ users: users(1000) }, { users: [] }]);
    const result = await listAllUsers(supabase);
    expect(result.data?.users).toHaveLength(1000);
    expect(listUsers).toHaveBeenCalledTimes(2);
  });

  it("normalises a missing email to null", async () => {
    const { supabase } = client([{ users: [{ id: "a" }, { id: "b", email: "b@x.test" }] }]);
    const result = await listAllUsers(supabase);
    expect(result.data?.users).toEqual([
      { id: "a", email: null },
      { id: "b", email: "b@x.test" },
    ]);
  });

  it("returns the error and no partial data when a page fails", async () => {
    const { supabase } = client([{ users: users(1000) }, { error: "rate limited" }]);
    expect(await listAllUsers(supabase)).toEqual({ data: null, error: { message: "rate limited" } });
  });

  it("gives up after 50 full pages", async () => {
    const listUsers = vi.fn(async () => ({ data: { users: users(1000) }, error: null }));
    const result = await listAllUsers({ auth: { admin: { listUsers } } });
    expect(listUsers).toHaveBeenCalledTimes(50);
    expect(result.data).toBeNull();
    expect(result.error?.message).toMatch(/safety limit/);
  });
});
