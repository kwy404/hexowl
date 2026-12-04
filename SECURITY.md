# Security policy

## Supported versions

Only the latest published version of hexowl receives fixes.

## Reporting a vulnerability

Please do not open a public issue for security problems. Use GitHub's
private vulnerability reporting on https://github.com/kwy404/hexowl/security
instead, with a description and, if possible, a small reproduction.

You can expect a first answer within a week. Once a fix is ready, a new
version is published and the advisory is made public with credit to you,
unless you prefer to stay anonymous.

hexowl only transforms strings and bytes in memory. It never evaluates input,
does network or file access, or touches global state unless you call
`install()`.
