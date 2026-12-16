import { redirect } from "@sveltejs/kit";
import { APIError } from "better-auth";
import { form, getRequestEvent, query } from "$app/server";
import { auth } from "#lib/server/auth.ts";
import { sql } from "#lib/server/database/index.ts";
import { report } from "#lib/server/report.ts";
import { signupSchema, loginSchema, resetPasswordSchema, forgotPasswordSchema } from "#lib/schema/auth.ts";

export const signup = form(signupSchema, async ({ team, brands, ...user }) => {
	let userId: string;
	try {
		const created = await auth.api.signUpEmail({ body: user });
		userId = created.user.id;
	} catch (error) {
		if (!(error instanceof APIError)) report(error, "auth.signup");
		return {
			error: error instanceof APIError ? error.body?.message : "Failed to sign up"
		};
	}

	// What they asked for, shown to the admin who approves them. The account exists either way, so a problem here
	// doesn't fail the signup. The admin can still set the team on the Users page.
	try {
		await sql`
			INSERT INTO user_profiles (user_id, requested_team, requested_brands)
			VALUES (${userId}, ${team}, ${brands}::text[])
			ON CONFLICT (user_id) DO UPDATE
				SET requested_team = EXCLUDED.requested_team,
				    requested_brands = EXCLUDED.requested_brands,
				    updated_at = now()
		`;
	} catch (error) {
		console.error("Failed to save the access request", error);
		report(error, "auth.signup.profile");
	}

	// New accounts wait for an admin, so the next page says so.
	redirect(303, "/pending");
});

export const login = form(loginSchema, async (user) => {
	try {
		const { request } = getRequestEvent();
		await auth.api.signInEmail({ body: user, headers: request.headers });
	} catch (error) {
		if (!(error instanceof APIError)) report(error, "auth.login");
		return {
			error: error instanceof APIError ? error.body?.message : "Invalid email or password"
		};
	}

	redirect(303, "/");
});

export const signout = form(async () => {
	try {
		const { request } = getRequestEvent();
    await auth.api.signOut({ headers: request.headers });
	} catch (error) {
		if (!(error instanceof APIError)) report(error, "auth.signout");
		return {
			error: error instanceof APIError ? error.body?.message : "Failed to sign out"
		};
  }
});

export const resetPassword = form(resetPasswordSchema , async (data) => {
	try {
		const { request } = getRequestEvent();
		await auth.api.resetPassword({
			body: {
				newPassword: data.password,
				token: data.token
			},
			headers: request.headers
		});
	} catch (error) {
		if (!(error instanceof APIError)) report(error, "auth.resetPassword");
		return {
      error: error instanceof APIError ? error.body?.message : "Invalid or expired reset link"
    };
	}

	redirect(303, "/login");
});

export const forgotPassword = form(forgotPasswordSchema, async (data) => {
  try {
    const { request } = getRequestEvent();

    await auth.api.requestPasswordReset({
      body: {
        email: data.email,
        redirectTo: "/reset-password",
      },
      headers: request.headers,
    });

    return { success: true };
  } catch (error) {
    if (!(error instanceof APIError)) report(error, "auth.forgotPassword");
    return {
      error: error instanceof APIError ? error.body?.message : "Failed to send reset email"
    };
  }
});

export const getUser = query(async () => {
	const { locals } = getRequestEvent();
  if (!locals.user) {
		redirect(307, "/login");
  }

	// Someone waiting for approval, or whose access was removed, sees the waiting page and nothing else.
	const status = (locals.user as { status?: unknown }).status;
	if (status === "pending" || status === "denied") {
		redirect(307, "/pending");
	}

	return locals.user;
});
