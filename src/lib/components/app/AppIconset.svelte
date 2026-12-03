<script lang="ts">
  import Iconset from "#lib/components/wcag-ui/Iconset.svelte";

  // Every icon the app uses, as one SVG sprite. Reference an icon with <use href="#id" />.
  // The stroke icons at the end (24px grid, 1.8 stroke, currentColor) are the newer set. To add
  // one, paste a <symbol> below with its stroke attributes on the symbol, not on the paths.
</script>

<Iconset>
  <symbol id="desktop">
    <path d="M20,17.9H4c-1.7,0-3-1.3-3-3V4.9c0-1.7,1.3-3,3-3h16c1.7,0,3,1.3,3,3v10c0,1.7-1.3,3-3,3ZM4,3.9c-.6,0-1,.4-1,1v10c0,.6.4,1,1,1h16c.6,0,1-.4,1-1V4.9c0-.6-.4-1-1-1H4ZM17,20.9c0-.6-.4-1-1-1h-8c-.6,0-1,.4-1,1s.4,1,1,1h8c.6,0,1-.4,1-1ZM11,17.9v3.2c0,.4.4.8,1,.8s1-.4,1-.8v-3.2"/>
  </symbol>
  <symbol id="tablet">
    <path d="M18,23H6c-1.7,0-3-1.3-3-3V4c0-1.7,1.3-3,3-3h12c1.7,0,3,1.3,3,3v16c0,1.7-1.3,3-3,3ZM6,3c-.6,0-1,.4-1,1v16c0,.6.4,1,1,1h12c.6,0,1-.4,1-1V4c0-.6-.4-1-1-1H6ZM13,18c0-.6-.4-1-1-1h0c-.6,0-1,.4-1,1s.5,1,1,1,1-.4,1-1Z"/>
  </symbol>
  <symbol id="mobile">
    <path d="M17,23H7c-1.7,0-3-1.3-3-3V4c0-1.7,1.3-3,3-3h10c1.7,0,3,1.3,3,3v16c0,1.7-1.3,3-3,3ZM7,3c-.6,0-1,.4-1,1v16c0,.6.4,1,1,1h10c.6,0,1-.4,1-1V4c0-.6-.4-1-1-1H7ZM13,18c0-.6-.4-1-1-1h0c-.6,0-1,.4-1,1s.5,1,1,1,1-.4,1-1Z"/>
  </symbol>
  <symbol id="image">
    <path d="M19 2H5C3.3 2 2 3.3 2 5v14c0 1.7 1.3 3 3 3h14c1.7 0 3-1.3 3-3V5c0-1.7-1.3-3-3-3ZM4 19V5c0-.6.4-1 1-1h14c.6 0 1 .4 1 1v7.6l-1.4-1.4c-1.2-1.2-3.1-1.2-4.2 0L5.6 20H5c-.6 0-1-.4-1-1Zm15 1H8.4l7.4-7.4c.4-.4 1-.4 1.4 0l2.8 2.8V19c0 .6-.4 1-1 1ZM9 12c1.7 0 3-1.3 3-3s-1.3-3-3-3-3 1.3-3 3 1.3 3 3 3Zm0-4c.6 0 1 .4 1 1s-.4 1-1 1-1-.4-1-1 .4-1 1-1Z"/>
  </symbol>
  <symbol id="video" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10.5 9.5v5l4-2.5z"/>
  </symbol>
  <symbol id="lock-alert-outline">
    <path d="M10 17C8.9 17 8 16.1 8 15C8 13.9 8.9 13 10 13C11.1 13 12 13.9 12 15S11.1 17 10 17M16 20V10H4V20H16M16 8C17.1 8 18 8.9 18 10V20C18 21.1 17.1 22 16 22H4C2.9 22 2 21.1 2 20V10C2 8.9 2.9 8 4 8H5V6C5 3.2 7.2 1 10 1S15 3.2 15 6V8H16M10 3C8.3 3 7 4.3 7 6V8H13V6C13 4.3 11.7 3 10 3M22 7H20V13H22V7M22 15H20V17H22V15Z" />
  </symbol>
  <symbol id="styling" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/>
    <circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/>
    <circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>
    <circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/>
    <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>
  </symbol>
  <symbol id="content" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 3h8l4 4v14H6zM14 3v4h4"/>
  </symbol>
  <symbol id="layout" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 4h16v16H4zM9 9h6v6H9z"/>
  </symbol>
  <symbol id="text" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 6h14M12 6v13M9 19h6"/>
  </symbol>
  <symbol id="content-positioning">
    <path d="M19 21.8H5c-1.5 0-2.8-1.2-2.8-2.8V5c0-1.5 1.2-2.8 2.8-2.8h14c1.5 0 2.8 1.2 2.8 2.8v14c0 1.5-1.2 2.8-2.8 2.8ZM5 3.8c-.7 0-1.2.6-1.2 1.2v14c0 .7.6 1.2 1.2 1.2h14c.7 0 1.2-.6 1.2-1.2V5c0-.7-.6-1.2-1.2-1.2H5ZM10 9h4c.6 0 1 .4 1 1v4c0 .6-.4 1-1 1h-4c-.6 0-1-.4-1-1v-4c0-.6.4-1 1-1Zm2.8-2v-.3c.3 0 .6 0 .8-.2.3-.3.3-.8 0-1.1l-1-1s-.2-.1-.2-.2h-.6s-.2 0-.2.2l-1 1c-.3.3-.3.8 0 1.1s.5.3.8.2V7c0 .4.3.8.8.8s.8-.3.8-.8Zm-.5 12.7s.2 0 .2-.2l1-1c.3-.3.3-.8 0-1.1s-.5-.3-.8-.2v-.3c0-.4-.3-.8-.8-.8s-.8.3-.8.8v.3c-.3 0-.6 0-.8.2s-.3.8 0 1.1l1 1s.2.1.2.2h.6Zm-5.8-6.2c.2-.2.3-.5.2-.8H7c.4 0 .8-.3.8-.8s-.3-.8-.8-.8h-.3c0-.3 0-.6-.2-.8s-.8-.3-1.1 0l-1 1s-.1.2-.2.2v.6s0 .2.2.2l1 1c.1.1.3.2.5.2s.4 0 .5-.2Zm12 0 1-1s.1-.2.2-.2v-.6s0-.2-.2-.2l-1-1c-.3-.3-.8-.3-1.1 0s-.3.5-.2.8h-.3c-.4 0-.8.3-.8.8s.3.8.8.8h.3c0 .3 0 .6.2.8s.3.2.5.2.4 0 .5-.2Z"/>
  </symbol>
  <symbol id="editor">
    <path d="M14.06,9L15,9.94L5.92,19H5V18.08L14.06,9M17.66,3C17.41,3 17.15,3.1 16.96,3.29L15.13,5.12L18.88,8.87L20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18.17,3.09 17.92,3 17.66,3M14.06,6.19L3,17.25V21H6.75L17.81,9.94L14.06,6.19Z" />
  </symbol>
  <symbol id="builds">
    <path d="M21,16.5C21,16.88 20.79,17.21 20.47,17.38L12.57,21.82C12.41,21.94 12.21,22 12,22C11.79,22 11.59,21.94 11.43,21.82L3.53,17.38C3.21,17.21 3,16.88 3,16.5V7.5C3,7.12 3.21,6.79 3.53,6.62L11.43,2.18C11.59,2.06 11.79,2 12,2C12.21,2 12.41,2.06 12.57,2.18L20.47,6.62C20.79,6.79 21,7.12 21,7.5V16.5M12,4.15L10.11,5.22L16,8.61L17.96,7.5L12,4.15M6.04,7.5L12,10.85L13.96,9.75L8.08,6.35L6.04,7.5M5,15.91L11,19.29V12.58L5,9.21V15.91M19,15.91V9.21L13,12.58V19.29L19,15.91Z" />
  </symbol>
  <symbol id="undo" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>
  </symbol>
  <symbol id="redo" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>
  </symbol>
  <symbol id="chevron-down">
    <path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
  </symbol>
  <symbol id="lock">
    <path d="M12 17a2 2 0 0 0 2-2 2 2 0 0 0-2-2 2 2 0 0 0-2 2 2 2 0 0 0 2 2m6-9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h1V6a5 5 0 0 1 5-5 5 5 0 0 1 5 5v2h1m-6-5a3 3 0 0 0-3 3v2h6V6a3 3 0 0 0-3-3z" />
  </symbol>
  <symbol id="check">
    <path d="M21 7 9 19l-5.5-5.5 1.41-1.41L9 16.17 19.59 5.59 21 7z" />
  </symbol>
  <symbol id="account-outline">
    <path d="M12 4a4 4 0 0 1 4 4 4 4 0 0 1-4 4 4 4 0 0 1-4-4 4 4 0 0 1 4-4m0 2a2 2 0 0 0-2 2 2 2 0 0 0 2 2 2 2 0 0 0 2-2 2 2 0 0 0-2-2m0 7c2.67 0 8 1.33 8 4v3H4v-3c0-2.67 5.33-4 8-4m0 1.9c-2.97 0-6.1 1.46-6.1 2.1v1.1h12.2V17c0-.64-3.13-2.1-6.1-2.1z" />
  </symbol>
  <symbol id="help-circle-outline">
    <path d="M11 18h2v-2h-2v2m1-16A10 10 0 0 0 2 12a10 10 0 0 0 10 10 10 10 0 0 0 10-10A10 10 0 0 0 12 2m0 18a8 8 0 0 1-8-8 8 8 0 0 1 8-8 8 8 0 0 1 8 8 8 8 0 0 1-8 8m0-14a4 4 0 0 0-4 4h2a2 2 0 0 1 2-2 2 2 0 0 1 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5a4 4 0 0 0-4-4z" />
  </symbol>
  <symbol id="library" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="8" y="3" width="12" height="15" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h9"/>
  </symbol>
  <symbol id="users" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="9" cy="8" r="3.5"/><path d="M2.5 20v-1a5.5 5.5 0 0 1 5.5-5.5h2A5.5 5.5 0 0 1 15.5 19v1"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18.5 14a5 5 0 0 1 3 4.6V20"/>
  </symbol>
  <symbol id="device-desktop" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>
  </symbol>
  <symbol id="device-phone" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>
  </symbol>
  <symbol id="device-tablet" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="4.5" y="3" width="15" height="18" rx="2.5"/><path d="M11 18h2"/>
  </symbol>
  <symbol id="notifications">
    <path d="M5.1 15.63V11Q5.1 9.6 5.64 8.31Q6.17 7.08 7.12 6.12Q8.08 5.17 9.31 4.64Q10.6 4.1 12 4.1Q13.4 4.1 14.69 4.64Q15.92 5.17 16.88 6.12Q17.83 7.08 18.36 8.31Q18.9 9.6 18.9 11V15.63L20.64 17.36Q20.7 17.43 20.75 17.5Q20.8 17.57 20.83 17.66Q20.87 17.74 20.88 17.82Q20.9 17.91 20.9 18Q20.9 18.09 20.88 18.18Q20.87 18.26 20.83 18.34Q20.8 18.43 20.75 18.5Q20.7 18.57 20.64 18.64Q20.51 18.76 20.34 18.83Q20.18 18.9 20 18.9H4Q3.91 18.9 3.82 18.88Q3.74 18.87 3.66 18.83Q3.57 18.8 3.5 18.75Q3.43 18.7 3.36 18.64Q3.3 18.57 3.25 18.5Q3.2 18.43 3.17 18.34Q3.13 18.26 3.12 18.18Q3.1 18.09 3.1 18Q3.1 17.82 3.17 17.66Q3.24 17.49 3.36 17.36L5.1 15.63ZM6.83 16.34Q6.76 16.51 6.64 16.64L6.17 17.1H17.83L17.36 16.64Q17.24 16.51 17.17 16.34Q17.1 16.18 17.1 16V11Q17.1 9.96 16.7 9.02Q16.31 8.1 15.61 7.39Q14.9 6.69 13.98 6.3Q13.04 5.9 12 5.9Q10.96 5.9 10.02 6.3Q9.1 6.69 8.39 7.39Q7.69 8.1 7.3 9.02Q6.9 9.96 6.9 11V16Q6.9 16.18 6.83 16.34ZM14.18 20.12Q14.26 20.13 14.34 20.17Q14.43 20.2 14.5 20.25Q14.57 20.3 14.64 20.36Q14.7 20.43 14.75 20.5Q14.8 20.57 14.83 20.66Q14.87 20.74 14.88 20.82Q14.9 20.91 14.9 21Q14.9 21.09 14.88 21.18Q14.87 21.26 14.83 21.34Q14.8 21.43 14.75 21.5Q14.7 21.57 14.64 21.64Q14.57 21.7 14.5 21.75Q14.43 21.8 14.34 21.83Q14.26 21.87 14.18 21.88Q14.09 21.9 14 21.9H10Q9.91 21.9 9.82 21.88Q9.74 21.87 9.66 21.83Q9.57 21.8 9.5 21.75Q9.43 21.7 9.36 21.64Q9.3 21.57 9.25 21.5Q9.2 21.43 9.17 21.34Q9.13 21.26 9.12 21.18Q9.1 21.09 9.1 21Q9.1 20.91 9.12 20.82Q9.13 20.74 9.17 20.66Q9.2 20.57 9.25 20.5Q9.3 20.43 9.36 20.36Q9.43 20.3 9.5 20.25Q9.57 20.2 9.66 20.17Q9.74 20.13 9.82 20.12Q9.91 20.1 10 20.1H14Q14.09 20.1 14.18 20.12Z" />
  </symbol>
  <symbol id="templates">
    <path d="M16 0H8C6.9 0 6 .9 6 2V18C6 19.1 6.9 20 8 20H20C21.1 20 22 19.1 22 18V6L16 0M20 18H8V2H15V7H20V18M4 4V22H20V24H4C2.9 24 2 23.1 2 22V4H4Z" />
  </symbol>
  <symbol id="content-copy">
    <path d="M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z" />
  </symbol>
  <symbol id="logout">
    <path d="M17 7L15.59 8.41L18.17 11H8V13H18.17L15.59 15.58L17 17L22 12M4 5H12V3H4C2.9 3 2 3.9 2 5V19C2 20.1 2.9 21 4 21H12V19H4V5Z" />
  </symbol>
  <symbol id="duplicate">
    <path d="M11,17H4A2,2 0 0,1 2,15V3A2,2 0 0,1 4,1H16V3H4V15H11V13L15,16L11,19V17M19,21V7H8V13H6V7A2,2 0 0,1 8,5H19A2,2 0 0,1 21,7V21A2,2 0 0,1 19,23H8A2,2 0 0,1 6,21V19H8V21H19Z" />
  </symbol>
  <symbol id="download-circle-outline">
    <path d="M8 17V15H16V17H8M16 10L12 14L8 10H10.5V6H13.5V10H16M12 2C17.5 2 22 6.5 22 12C22 17.5 17.5 22 12 22C6.5 22 2 17.5 2 12C2 6.5 6.5 2 12 2M12 4C7.58 4 4 7.58 4 12C4 16.42 7.58 20 12 20C16.42 20 20 16.42 20 12C20 7.58 16.42 4 12 4Z" />
  </symbol>
  <symbol id="delete" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>
  </symbol>
  <symbol id="dots-vertical">
    <path d="M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z" />
  </symbol>
  <symbol id="dots-horizontal">
    <path d="M16,12A2,2 0 0,1 18,10A2,2 0 0,1 20,12A2,2 0 0,1 18,14A2,2 0 0,1 16,12M10,12A2,2 0 0,1 12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12M4,12A2,2 0 0,1 6,10A2,2 0 0,1 8,12A2,2 0 0,1 6,14A2,2 0 0,1 4,12Z" />
  </symbol>
  <symbol id="chevron-left">
    <path d="M15.41 16.58 10.83 12l4.58-4.59L14 6l-6 6 6 6 1.41-1.42Z" />
  </symbol>
  <symbol id="close">
    <path d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z" />
  </symbol>
  <symbol id="file-document-outline">
    <path d="M6,2A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2H6M6,4H13V9H18V20H6V4M8,12V14H16V12H8M8,16V18H13V16H8Z" />
  </symbol>
  <symbol id="plus-circle-outline">
    <path d="M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M13,7H11V11H7V13H11V17H13V13H17V11H13V7Z" />
  </symbol>
  <symbol id="pencil-outline">
    <path d="M14.06,9L15,9.94L5.92,19H5V18.08L14.06,9M17.66,3C17.41,3 17.15,3.1 16.96,3.29L15.13,5.12L18.88,8.87L20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18.17,3.09 17.92,3 17.66,3M14.06,6.19L3,17.25V21H6.75L17.81,9.94L14.06,6.19Z" />
  </symbol>
  <symbol id="exit-to-app">
    <path  d="M11.7,5h4.7c.5,0,1,0,1.3,0,.4,0,.7,0,1.1.3.5.3.9.7,1.2,1.2.2.3.2.7.3,1.1,0,.4,0,.8,0,1.3v5.9c0,.5,0,1,0,1.3,0,.4,0,.7-.3,1.1-.3.5-.7.9-1.2,1.2-.3.2-.7.2-1.1.3-.4,0-.8,0-1.3,0h-4.9c-.2,0-.3,0-.5,0-1.3-.1-2.3-1.2-2.5-2.5,0-.1,0-.3,0-.5h0c0-.5.3-.8.8-.8s.8.3.8.8,0,.3,0,.4c0,.6.5,1.1,1.1,1.1,0,0,.1,0,.4,0h4.8c.6,0,1,0,1.3,0,.3,0,.4,0,.5-.1.2-.1.4-.3.5-.5,0,0,0-.2.1-.5,0-.3,0-.7,0-1.3v-5.9c0-.6,0-1,0-1.3,0-.3,0-.4-.1-.5-.1-.2-.3-.4-.5-.5l.3-.7-.3.7c0,0-.2,0-.5-.1-.3,0-.7,0-1.3,0h-4.6c-.5,0-.6,0-.7,0-.5,0-.9.5-1,1,0,.1,0,.2,0,.7s-.3.8-.8.8-.8-.3-.8-.8h0c0-.5,0-.8,0-1,.2-1.1,1.1-1.9,2.2-2.2.3,0,.6,0,1,0h0ZM6.1,12.5l1,1c.3.3.3.8,0,1.1-.3.3-.8.3-1,0l-2.2-2.2c-.3-.3-.3-.8,0-1.1l2.2-2.2c.3-.3.8-.3,1.1,0,.3.3.3.8,0,1.1,0,0,0,0,0,0l-1,1h6.7c.4,0,.8.3.8.8s-.3.8-.8.8h-6.7Z"/>
  </symbol>
  <symbol id="logo">
    <rect x="25" y="70" width="50" height="8" rx="1" fill="none" stroke="#111" stroke-width="2.5"/>
    <rect x="28" y="56" width="20" height="12" rx="1" fill="none" stroke="#111" stroke-width="2.5"/>
    <rect x="52" y="50" width="12" height="18" rx="1" fill="none" stroke="#111" stroke-width="2.5"/>
    <rect x="30" y="46" width="10" height="8" rx="1" fill="none" stroke="#111" stroke-width="2.5"/>
    <rect x="42" y="42" width="16" height="12" rx="1" fill="none" stroke="#111" stroke-width="2.5"/>
    <rect x="32" y="30" width="12" height="14" rx="1" fill="none" stroke="#111" stroke-width="2.5"/>
    <rect x="48" y="34" width="8" height="6" rx="1" fill="none" stroke="#111" stroke-width="2.5"/>
    <rect x="58" y="36" width="10" height="8" rx="1" fill="none" stroke="#111" stroke-width="2.5"/>
    <rect x="34" y="24" width="6" height="4" rx="0.5" fill="none" stroke="#111" stroke-width="2.5"/>
    <rect x="42" y="22" width="8" height="6" rx="0.5" fill="none" stroke="#111" stroke-width="2.5"/>
    <rect x="52" y="26" width="6" height="5" rx="0.5" fill="none" stroke="#111" stroke-width="2.5"/>
  </symbol>
  <symbol id="heading">
    <path d="M19 20h-4a1 1 0 010-2h1v-5H8v5h1a1 1 0 010 2H5a1 1 0 010-2h1V6H5a1 1 0 010-2h4a1 1 0 010 2H8v5h8V6h-1a1 1 0 010-2h4a1 1 0 010 2h-1v12h1a1 1 0 010 2z"/>
  </symbol>
  <symbol id="inspect">
    <path d="M4 4h4v2H6v2H4V4zm10 0h4v4h-2V6h-2V4zM4 14h2v2h2v2H4v-4zM11 11l8 3.5-3.2 1.2L14.5 19 11 11z" />
  </symbol>
  <symbol id="spacing">
    <path d="M4 3a1 1 0 100 2 1 1 0 100-2M8 3a1 1 0 100 2 1 1 0 100-2M12 3a1 1 0 100 2 1 1 0 100-2M16 3a1 1 0 100 2 1 1 0 100-2M20 3a1 1 0 100 2 1 1 0 100-2M4 7a1 1 0 100 2 1 1 0 100-2M20 7a1 1 0 100 2 1 1 0 100-2M4 11a1 1 0 100 2 1 1 0 100-2M20 11a1 1 0 100 2 1 1 0 100-2M4 15a1 1 0 100 2 1 1 0 100-2M20 15a1 1 0 100 2 1 1 0 100-2M4 19a1 1 0 100 2 1 1 0 100-2M8 19a1 1 0 100 2 1 1 0 100-2M12 19a1 1 0 100 2 1 1 0 100-2M16 19a1 1 0 100 2 1 1 0 100-2M20 19a1 1 0 100 2 1 1 0 100-2M17 16V8a1 1 0 00-1-1H8a1 1 0 00-1 1v8a1 1 0 001 1h8a1 1 0 001-1zM9 9h6v6H9z" />
  </symbol>
  <symbol id="align-top" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 4h16M8 8v12M14 8v8"/>
  </symbol>
  <symbol id="carousel" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M3 7h4v10H3zM10 5h4v14h-4zM17 7h4v10h-4z"/>
  </symbol>
  <symbol id="logo-placeholder" fill="none" stroke="#1a1a1a" stroke-width="1.6" stroke-linejoin="round">
    <rect x="4" y="14" width="16" height="6"/><rect x="7" y="8" width="7" height="6"/><rect x="11" y="3" width="6" height="5"/>
  </symbol>
  <symbol id="card" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="4" y="5" width="16" height="14" rx="2"/><path d="M9 10a1.6 1.6 0 1 0 0-.01M5 18l5-5 4 4 2-2 3 3"/>
  </symbol>
  <symbol id="align-bottom" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 20h16M8 4v12M14 8v8"/>
  </symbol>
  <symbol id="appearance" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4-4-8-9-8z"/>
  </symbol>
  <symbol id="product-card" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1"/>
  </symbol>
  <symbol id="align-left" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 4v16M8 8h12M8 14h8"/>
  </symbol>
  <symbol id="headings" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 4v16M18 4v16M6 12h12"/>
  </symbol>
  <symbol id="offer-callout" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M19 5L5 19"/><circle cx="7" cy="7" r="2"/><circle cx="17" cy="17" r="2"/>
  </symbol>
  <symbol id="align-center" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 4v16M6 8h12M8 14h8"/>
  </symbol>
  <symbol id="align-middle" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 12h16M8 6v12M14 8v8"/>
  </symbol>
  <symbol id="align-right" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20 4v16M4 8h12M8 14h8"/>
  </symbol>
  <symbol id="cta" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="8" width="18" height="8" rx="4"/><path d="M8 12h8"/>
  </symbol>
  <symbol id="badge" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="9" r="6"/><path d="M8.6 13.8 7 21l5-3 5 3-1.6-7.2"/>
  </symbol>
  <symbol id="plus" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 5v14M5 12h14"/>
  </symbol>
  <symbol id="position" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>
  </symbol>
  <symbol id="size" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 18l5-12 5 12M6 14h6M17 8h3M18.5 6.5v3"/>
  </symbol>
  <symbol id="advanced" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>
  </symbol>
  <symbol id="trash" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>
  </symbol>
  <symbol id="account" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>
  </symbol>
  <symbol id="arrows" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6"/>
  </symbol>
  <symbol id="autoplay" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M8 5.5v13l11-6.5z"/>
  </symbol>
  <symbol id="dots" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 12h.01M12 12h.01M18 12h.01"/>
  </symbol>
  <symbol id="drag-handle" fill="currentColor">
    <circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/>
  </symbol>
  <symbol id="edit" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>
  </symbol>
  <symbol id="empty-builds" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>
  </symbol>
  <symbol id="eye-off" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/>
  </symbol>
  <symbol id="history" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7.5V12l3 2"/>
  </symbol>
  <symbol id="eye" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>
  </symbol>
  <symbol id="filter" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 5h16l-6 7v6l-4 2v-8z"/>
  </symbol>
  <symbol id="help" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17v.01"/>
  </symbol>
  <symbol id="search" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>
  </symbol>
  <symbol id="share" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="6" cy="12" r="2.4"/><circle cx="18" cy="6" r="2.4"/><circle cx="18" cy="18" r="2.4"/><path d="M8.2 10.9l7.6-3.8M8.2 13.1l7.6 3.8"/>
  </symbol>
  <symbol id="users" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 3-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M17.5 14.7c1.7.5 2.8 1.9 3.2 4.3"/>
  </symbol>
  <symbol id="bold" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7 4.5h5.5a3.5 3.5 0 0 1 0 7H7z"/><path d="M7 11.5h6.5a3.5 3.5 0 0 1 0 7H7z"/>
  </symbol>
  <symbol id="italic" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10 4.5h7M7 19.5h7M14 4.5l-4 15"/>
  </symbol>
  <symbol id="link" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>
  </symbol>
  <symbol id="list-bullet" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10 7h10M10 12h10M10 17h10"/><path d="M5 7h.01M5 12h.01M5 17h.01" stroke-width="3"/>
  </symbol>
  <symbol id="list-number" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M11 7h9M11 12h9M11 17h9"/><path d="M4.5 6 6 5v4.5"/><path d="M4 12.2a1.4 1.4 0 1 1 2.6.7L4 15.5h2.8"/><path d="M4 17h2.5l-1.4 1.5a1.4 1.4 0 1 1-1.1 2.3"/>
  </symbol>
  <symbol id="clear-format" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 4.5h8M13 4.5 10.5 15"/><path d="M13 14.5l5 5M18 14.5l-5 5"/>
  </symbol>
  <symbol id="shape-rounded" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="7" width="18" height="10" rx="3"/>
  </symbol>
  <symbol id="shape-pill" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="7" width="18" height="10" rx="5"/>
  </symbol>
  <symbol id="shape-square" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="7" width="18" height="10" rx="0"/>
  </symbol>
</Iconset>
