# @job-manager/testing

Shared code for backend tests.

## Purpose

Packages and applications set up their tests the same way and do not copy test
helpers from each other.

## What is inside

- Global setup: prepares the environment before a run and cleans up after it.
- Test database: a separate, ready to use database for every test file.
- Test data: records that tests of several packages need.

## Limits

- Backend only: it is not isomorphic.
- Shared code only: what one package needs stays next to its tests.

## How to connect

Add `@job-manager/testing/global-setup` to `globalSetup` in the Vitest config.
