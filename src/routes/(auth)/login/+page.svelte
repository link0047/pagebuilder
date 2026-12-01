<script lang="ts">
  import { onMount } from "svelte";
  import { SvelteSet } from "svelte/reactivity";
  import { login } from "#lib/api/auth.remote.js";
  import { loginSchema } from "#lib/schema/auth.js";
  import AuthCard from "#lib/components/app/AuthCard.svelte";
  import PasswordField from "#lib/components/app/PasswordField.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Link from "#lib/components/wcag-ui/Link.svelte";
  import debounce from "#lib/utils/debounced.js";
  import { beforeNavigate } from "$app/navigation";

  type FormStatus = "idle" | "loading" | "error" | "success";

  const loginForm = login.preflight(loginSchema);

  let formRef: HTMLFormElement | null = null;
  let hasSubmitted = $state(false);
  let activeField = $state<string | null>(null);
  let status = $state<FormStatus>("idle");
  let serverErrorMessage = $state<string | null>(null);
  const modifiedSinceLastSubmit = new SvelteSet<string>();

  // Returns the message to show, or undefined for no error. Textfield marks
  // itself invalid whenever it receives an error message.
  function getFieldError(fieldName: "email" | "password"): string | undefined {
    if (status === "loading" || status === "success" || loginForm.pending) return undefined;
    if (activeField === fieldName) return undefined;

    const issues = loginForm.fields[fieldName].issues?.() || [];
    if (issues.length > 0) return issues[0].message;

    const isModified = modifiedSinceLastSubmit.has(fieldName);
    const showServerError = status === "error" && !isModified && fieldName === "password";

    return showServerError ? (serverErrorMessage ?? undefined) : undefined;
  }

  function handleSubmit() {
    hasSubmitted = true;
    activeField = null;
    loginForm.validate();
    validateInput.cancel();
  }

  function handleInput({ target }: Event) {
    const name = (target as HTMLInputElement).name;
    modifiedSinceLastSubmit.add(name);
    validateInput();
  }

  function handleFocusIn({ target }: FocusEvent) {
    activeField = (target as HTMLInputElement).name;
  }

  function handleFocusOut({ target }: FocusEvent) {
    activeField = null;
    const input = target as HTMLInputElement;

    // Validate on blur if the user has tried to submit before OR if they've typed something
    if (hasSubmitted || input.value.length > 0) {
      loginForm.validate();
    }
  }

  const handleEnhance = loginForm.enhance(async ({ submit }) => {
    serverErrorMessage = null;
    status = "loading";
    hasSubmitted = true;
    modifiedSinceLastSubmit.clear();
    validateInput.cancel();

    await submit();

    if (loginForm.result?.error) {
      serverErrorMessage = loginForm.result.error;
      status = "error";
    }
  });

  const validateInput = debounce(() => {
    if (hasSubmitted) loginForm.validate();
  }, 300);

  const emailError = $derived(getFieldError("email"));
  const passwordError = $derived(getFieldError("password"));

  beforeNavigate(({ shallow, type }) => {
    if (shallow && type === "goto") return;

    serverErrorMessage = null;
    status = "idle";
  });

  onMount(() => {
    status = "idle";
    hasSubmitted = false;
    serverErrorMessage = null;
    modifiedSinceLastSubmit.clear();
    formRef?.reset();
  });
</script>

<svelte:head>
  <title>Login - Page Builder</title>
</svelte:head>

<AuthCard title="Sign In to Build" subtitle="Let's create something amazing">
  {#snippet icon()}
    <Icon size="96px"><use href="/favicon.svg"></use></Icon>
  {/snippet}
  <form
    bind:this={formRef}
    class="login-form"
    {...handleEnhance}
    oninput={handleInput}
    onsubmit={handleSubmit}
    onfocusin={handleFocusIn}
    onfocusout={handleFocusOut}
  >
    <fieldset disabled={Boolean(loginForm.pending)} class="login-form__fieldset">
      <legend class="visually-hidden">Sign in to your account</legend>
      <Textfield
        label="Email"
        shape="curved"
        autocomplete="username"
        {...loginForm.fields.email.as("email")}
        error={emailError}
      />
      <div class="login-form__password-group">
        <PasswordField
          autocomplete="current-password"
          {...loginForm.fields.password.as("password")}
          error={passwordError}
        />
        <Link href="/forgot-password" underline="always">Forgot your password?</Link>
      </div>
    </fieldset>
    <Button type="submit" shape="pill" fullWidth loading={Boolean(loginForm.pending)}>
      Sign In
    </Button>
  </form>
  {#snippet footer()}
    <span class="login-footer__text">Don't have an account? <Link href="/signup" underline="always">Sign up</Link></span>
  {/snippet}
</AuthCard>

<style>
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .login-form {
    --wcag-ui-link-font-weight: 500;

    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .login-form__fieldset {
    border: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .login-form__password-group {
    display: flex;
    flex-direction: column;
    gap: .5rem;
    font-size: 0.875rem;
  }

  .login-footer__text {
    --wcag-ui-link-font-weight: 500;

    font-size: 0.875rem;
    color: #5d5d5d;
  }
</style>
