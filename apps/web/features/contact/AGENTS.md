# Contact

`/contact` is the contact page. `/support` redirects to it, and `/donate` is a separate page.

- Keep the `#contact` id and the `DonateHashRedirect` component so old `#donate` links land on `/donate`.
- The contact form posts to the API's `contact` feature through `presenceApiBaseUrl()`; delivery is configured there.
