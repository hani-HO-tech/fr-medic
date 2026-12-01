# Yalidine integration

## Status: blocked on official materials

No Yalidine API documentation, account access, credentials, or verified endpoint contract is available in this workspace. No API client or successful shipment flow has been implemented. Do not infer endpoint URLs, authentication, request fields, response formats, polling intervals, or webhook support.

## Required before implementation

Obtain the official documentation and test credentials from the owner's Yalidine account. Verify permitted rate lookup, wilaya/municipality/office data, shipment creation, tracking, COD handling, status synchronization, retries, and service availability for the intended zones.

## Approved workflow to preserve

1. Customer submits an order without a shipment being created.
2. Manager reviews details and confirms the order; inventory reservation occurs at that approved point.
3. Manager confirms the delivery fee and address with the customer.
4. Manager explicitly starts shipment creation.
5. Save only the real provider reference/status returned by the verified API.
6. Synchronize status only by a documented provider mechanism; allow manual refresh/retry with audit records.

Fallback delivery prices, if later configured, must be labelled estimates. They are not verified quotes and cannot be silently charged. Keep a development adapter separate from production and never simulate a successful production shipment.