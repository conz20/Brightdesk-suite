# Future public website and Help readiness

This is a future planning checklist, not a statement that Brightdesk already has a separate public website repository or that a website launch is approved.

The reference repository `storytold/html_test` is an example collection, not a testing framework. The useful idea to retain is checking how real HTML documents are interpreted by browsers and link-preview systems.

## Before a public website or Help site launches

### HTML and page metadata
- [ ] Use a valid HTML5 document structure and a meaningful document language.
- [ ] Give every page a unique, descriptive title.
- [ ] Add a useful meta description to each public page.
- [ ] Set a canonical URL when the final public URL structure is established.
- [ ] Check that page headings follow a logical hierarchy.

### Link previews
- [ ] Add Open Graph title, description, type, URL and image metadata.
- [ ] Use an original Brightdesk image with an absolute, publicly reachable HTTPS URL.
- [ ] Check preview images for correct dimensions, cropping and useful alternative text where applicable.
- [ ] Test representative page URLs with link-preview validators before launch.
- [ ] Do not add video metadata unless the page genuinely contains a public video.

### Accessibility and browser behaviour
- [ ] Set the page language correctly.
- [ ] Check keyboard navigation, visible focus, labels, contrast and image alternatives.
- [ ] Check pages in current supported desktop browsers.
- [ ] Check that links, navigation and search work without JavaScript-dependent dead ends where practical.
- [ ] Verify that missing images, styles or scripts fail gracefully.

### Brightdesk-specific boundaries
- [ ] Keep Brightdesk Help as a separate public documentation website, not another customer application inside the Suite.
- [ ] Keep everyday Help separate from deeper technical documentation.
- [ ] Use original Brightdesk branding and assets.
- [ ] Keep Help and the applications free; do not introduce accounts, subscriptions, advertising, tracking, analytics, telemetry or customer-content uploads.
- [ ] Keep public hosting and release infrastructure independent of the owner's personal computer.
- [ ] Follow the approved desktop-first Help scope; do not silently expand the project into a mobile app.

## Scope of automated checks

The Suite's automated tests should validate the HTML entry-point contracts of the ten customer applications. Public website-specific metadata and link-preview checks belong with the future website once its repository, domain and deployment approach exist.

Do not add social-sharing metadata to private Electron application pages just to imitate a public website. Do not create a separate test repository until a genuinely shared browser-testing system is needed by multiple projects.
