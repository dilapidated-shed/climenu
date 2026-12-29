# SSH task discovery

The fixture starts at the SSH topic with an empty history. It accepts a topic,
a goal phrase or a public-key filename as a browsing cue. Each result points
to one operation in Climenu's command record. Choosing a situation previews
a next move. Nothing observed in this page came from the filesystem or a server.

## Type sketch

An operation has a stable ID, discovery cues and routes. Each route pairs a
reported situation with a move. A move describes prerequisites, local and
remote effects, the observation to make afterwards and concrete command text.
For key login, the selector takes local key availability, a destination (host,
port and account) and a report. A report about a remote key carries its
fingerprint and destination. Only a matching authenticated report with a
selected signing key takes the direct key-login route. Enrollment, password
success and reports for another key or destination leave verification open.

The page is a pure projection. Browser input only filters cards or selects a
route. Examples assume a direct Unix SSH server on port 22 and a file-backed
key. The names and fingerprints in the fixture are illustrative.

## Reproduce the fixtures

Start with a bootstrapped [Idriç compiler](https://github.com/isomorphisms/Idric/commit/b2f4c2488d0aa55cd947535eb9b61ff0e6bba963).
In a fresh temporary source directory, put the proposed `Tasks.idric`,
`Climenu.idric` and this directory's `Fixture.idric` side by side. Let
`IDRIC` name the absolute path to that compiler's `_/build/exec/idris2`.
For the repository-local bootstrap, set `IDRIS2_PREFIX` to its
`_/bootstrap-build` and `CHEZ` to its `_/.tools/bin/scheme`.

| Run from the temporary source directory | Expected result |
| --- | --- |
| `"$IDRIC" --check Fixture.idric` | All three modules typecheck. |
| `"$IDRIC" --cg chez --exec Fixture.decisions Fixture.idric` | Standard output matches `expected.tsv` byte for byte. |
| `"$IDRIC" --cg chez --exec Fixture.page Fixture.idric` | Standard output is the checked-in `ssh.html`. |
| `"$IDRIC" --cg chez --exec Fixture.ordinary_page Fixture.idric` | A flags-only page for an unrelated executable. |

Check first so compiler progress messages stay out of the rendered pages.
The SSH page includes a single sample help line for `-T`. A browser can open
the saved page directly from disk. To repeat the UI checks, save the two page
outputs and run `browser-check.cjs` with Node and their absolute paths, SSH
first. The developer check uses Playwright and Chromium. Set `TEST_CHROMIUM`
to use a particular browser executable.

## Executed evidence

- **Compiler and host execution.** Climenu base
  `b39dbb2bd44d0f87d3321f01c995edb80358b21b`. Idriç
  `b2f4c2488d0aa55cd947535eb9b61ff0e6bba963`, Chez 10.4.1, x86-64 Linux.
  The original source stopped at the lowercase record constructor `make_flag`.
  The proposal uses capitalized record constructors and retains the public
  help-to-HTML entry point. The real compiler checked all three proposed
  modules. Its Chez backend executed the fixture. All 24 TSV rows matched and
  the renderer produced the two pages. No language fallback was used.
- **Browser.** Chromium 158 opened the generated SSH fixture from disk, in an
  offline browser context at 390 CSS pixels. Topic, public-key object name,
  filename and goal converged on the key-login operation. All 11 key
  situations opened the expected move and command preview. Shell, remote
  command, flags, no-match feedback, escaping, focus and cursor restoration
  also passed. There were zero external page requests.
- **Authentication.** A separate OpenSSH 10.0p2 client and local
  `sshd -i` communicated through a process pipe. The test created temporary
  host and user keys, pinned the temporary host key, disabled password
  authentication, and forced the server command to `true`. It used the
  verification example's client settings with test-only transport, host-key
  files, account and identity path substitutions. With the same selected
  private key, an empty authorization file yielded exit 255. Authorizing a
  different key also yielded 255. Authorizing the selected key yielded 0,
  the matching selected fingerprint in both acceptance and signing messages,
  and authentication using publickey. No network listener, personal identity,
  account configuration or external host was involved. The enrollment command
  itself was inspected in the interface; this test supplied the authorization
  files directly.
- **Source and integration boundaries.** An inspection of OpenSSH's effective
  client options (`ssh -G`) showed a single explicit identity file, disabled
  agent and certificate use, and publickey as the preferred method. The page
  makes no attempt to detect or retain real account state. No shell or keyboard
  integration was installed. No Idriç language change was needed for this slice.
