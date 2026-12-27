# @job-manager/lib

This package holds technical helpers and contains no domain knowledge.

It is isomorphic, which means that the same code works on the web and in Node. Do not use
an API that only the browser or only Node has.

Each topic lives in `src/<topic>/` and has its own entry point. Do not add a root export.
