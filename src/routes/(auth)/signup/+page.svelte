<script lang="ts">
  import { signup } from "#lib/api/auth.remote.js";
  import { signupSchema } from "#lib/schema/auth.js";
  import AuthCard from "#lib/components/app/AuthCard.svelte";
  import PasswordField from "#lib/components/app/PasswordField.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";
  import Select from "#lib/components/wcag-ui/Select.svelte";
  import CheckboxField from "#lib/components/app/CheckboxField.svelte";
  import { BRAND_IDS, type BrandId } from "#lib/types/builds.types.js";
  import { TEAMS } from "#lib/types/roles.types.js";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Link from "#lib/components/wcag-ui/Link.svelte";
  import debounce from "#lib/utils/debounced.js";

  const signupForm = signup.preflight(signupSchema);

  const BRAND_LABELS: Record<BrandId, string> = { spencers: "Spencer's", spirit: "Spirit" };
  const BRAND_DOTS: Record<BrandId, string> = { spencers: "#0f9d94", spirit: "#e8710a" };

  let hasSubmitted = $state(false);
  let activeField = $state<string | null>(null);

  // Returns the message to show, or undefined for no error. Textfield marks
  // itself invalid whenever it receives an error message.
  function getFieldError(fieldName: "name" | "email" | "password" | "team"): string | undefined {
    if (activeField === fieldName) return undefined;

    return signupForm.fields[fieldName].issues?.()?.[0]?.message;
  }

  function handleSubmit() {
    hasSubmitted = true;
    validateInput.cancel();
  }

  function handleFocusIn({ target }: FocusEvent) {
    activeField = (target as HTMLInputElement).name;
  }

  function handleFocusOut({ target }: FocusEvent) {
    activeField = null;
    const input = target as HTMLInputElement;

    // Validate on blur if the user has tried to submit before OR if they've typed something
    if (hasSubmitted || input.value.length > 0) {
      signupForm.validate();
    }
  }

  const handleEnhance = signupForm.enhance(async ({ submit }) => {
    hasSubmitted = true;
    validateInput.cancel();
    await submit();
  });

  const validateInput = debounce(() => {
    if (!hasSubmitted) return;

    signupForm.validate();
  }, 300);

  const fullnameError = $derived(getFieldError("name"));
  const emailError = $derived(getFieldError("email"));
  const passwordError = $derived(getFieldError("password"));
  const teamError = $derived(getFieldError("team"));
</script>

<svelte:head>
  <title>Request Access - Page Builder</title>
</svelte:head>

<AuthCard title="Request Access" subtitle="Ask for access to Page Builder. An admin approves new accounts.">
  {#snippet icon()}
    <Icon size="96px"><use href="/favicon.svg"></use></Icon>
  {/snippet}
  <form
    class="signup-form"
    {...handleEnhance}
    oninput={validateInput}
    onsubmit={handleSubmit}
    onfocusin={handleFocusIn}
    onfocusout={handleFocusOut}
  >
    <Textfield
      label="Full Name"
      shape="curved"
      autocomplete="name"
      {...signupForm.fields.name.as("text")}
      error={fullnameError}
    />
    <Textfield
      label="Email"
      shape="curved"
      autocomplete="username"
      {...signupForm.fields.email.as("email")}
      error={emailError}
    />
    <Select
      label="Team"
      shape="curved"
      indicator="chevron"
      description="An admin confirms this before you can sign in."
      {...signupForm.fields.team.as("select")}
      error={teamError}
    >
      <option value="">Choose your team</option>
      {#each TEAMS as team (team)}
        <option value={team}>{team}</option>
      {/each}
    </Select>
    <fieldset class="signup-brands">
      <legend>Usually works on <span class="signup-brands__optional">(optional)</span></legend>
      <div class="signup-brands__options">
        {#each BRAND_IDS as brand (brand)}
          <CheckboxField
            bordered
            label={BRAND_LABELS[brand]}
            {...signupForm.fields.brands.as("checkbox", brand)}
          >
            {#snippet leading()}
              <span class="signup-brands__dot" style:background-color={BRAND_DOTS[brand]}></span>
            {/snippet}
          </CheckboxField>
        {/each}
      </div>
    </fieldset>
    <PasswordField
      autocomplete="new-password"
      {...signupForm.fields.password.as("password")}
      error={passwordError}
      description="Must be at least 8 characters with a mix of letters and numbers"
    />
    <Button type="submit" shape="pill" fullWidth loading={Boolean(signupForm.pending)}>
      Request access
    </Button>
  </form>
  {#snippet footer()}
    <span class="signup-footer__text">Already have an account? <Link href="/login" underline="always">Sign in</Link></span>
  {/snippet}
</AuthCard>

<style>
  .signup-form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .signup-brands {
    display: flex;
    flex-direction: column;
    gap: .5rem;
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .signup-brands legend {
    margin-block-end: .5rem;
    padding: 0;
    font-size: .875rem;
  }

  .signup-brands__optional {
    color: #5d5d5d;
  }

  .signup-brands__options {
    display: flex;
    flex-direction: column;
    gap: .5rem;
  }

  .signup-brands__dot {
    flex: none;
    inline-size: .625rem;
    block-size: .625rem;
    border-radius: 50%;
  }

  .signup-footer__text {
    --wcag-ui-link-font-weight: 500;

    font-size: 0.875rem;
    color: #5d5d5d;
  }
</style>
