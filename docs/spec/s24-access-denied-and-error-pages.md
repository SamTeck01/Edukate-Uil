# Screen 24 — Access Denied and Error Pages


## Purpose
Handle restricted, missing, or failed pages without leaving users stuck.

## Required states
- Access denied: explain that the user lacks permission and provide a route back.
- Not found: explain that the page or material does not exist and link to the library or home.
- General error: explain that the action could not be completed and offer retry where appropriate.
- Do not expose internal technical details.

## Acceptance criteria
- Error pages do not leave users stuck.
- Navigation works from error pages.
- Restricted pages remain protected.
- Internal technical details are not exposed.
