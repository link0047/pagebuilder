import { defineEnvVars } from "@sveltejs/kit/env";

export const variables = defineEnvVars({
	BETTER_AUTH_URL: { static: true },
	DATABASE_URL: { static: true },
	BETTER_AUTH_SECRET: { static: true },
	CLOUDINARY_CLOUD_NAME: { static: true },
	CLOUDINARY_API_KEY: { static: true },
	CLOUDINARY_API_SECRET: { static: true },
	RESEND_API_KEY: { static: true }
});
