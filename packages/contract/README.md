# @job-manager/contract

The contract is the common language of the application. The backend and the frontend must
both follow it strictly.

It is isomorphic, which means that the same code works on the web and in Node. Do not use
an API that only the browser or only Node has.

The contract defines the shape and the limits of values, but it contains no business
rules. A definition that only one side needs stays on that side.
