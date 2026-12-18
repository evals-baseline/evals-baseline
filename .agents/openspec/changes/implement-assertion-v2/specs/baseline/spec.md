# Baseline Specification Delta

## MODIFIED Requirements

### Requirement: Reject invalid JSON and ambiguous keys before interpreting fields

The reader SHALL decode each complete file as strict UTF-8 JSON. It MUST reject invalid encoding, invalid syntax, trailing input and duplicate decoded member names in any one object, including nested objects and ignored native fields. It MUST NOT keep a first or last occurrence. Keys are exact decoded strings, not trimmed, case-folded or Unicode-normalized. A parse error gives `invalid` on that side, not a partial document, raw parser message or invented slot findings.

#### Scenario: Syntax wins over a duplicate

- **WHEN** a control contains `{"a":1,"a":2,}`
- **THEN** the invalid JSON syntax prevents field interpretation; the only public control finding for that file is `invalid`.

#### Scenario: An escaped duplicate wins over the version

- **WHEN** a control contains `{"schema":"policy/2.1","x":[{"a":1,"\u0061":2}]}`
- **THEN** the duplicate decoded key blocks interpretation before version or field checks, yielding control `invalid`.

#### Scenario: Broken transport or syntax

- **WHEN** a file contains malformed UTF-8 inside a string, a trailing comma or two concatenated roots
- **THEN** the reader rejects the file instead of inserting a replacement character or accepting a prefix.

### Requirement: Reject a non-object root and preserve the refusal reason

The manifest, policy and trust roots MUST be objects. The separate proposal input `rules.json` MUST be an array. Missing files, resource excess and other decode or control shape failures SHALL retain the distinct closed reasons `missing`, `limit` and `invalid`. A bad root MUST NOT supply any defaults or public ids.

#### Scenario: Reusing names in different objects is valid

- **WHEN** two distinct valid rules each carry their own `id` member
- **THEN** the repeated member name is legal across those objects, but a policy root of `[]` or `null` gives control `invalid`.

#### Scenario: An array in the wrong file

- **WHEN** `policy.json` contains just an array of otherwise valid rules
- **THEN** it is an invalid control, not a policy; the array is the intended form only for `rules.json`.

#### Scenario: Missing or null

- **WHEN** an operator removes `manifest.json` or replaces it with `null`
- **THEN** both block; the former gives control `missing`, the latter control `invalid`.

### Requirement: Read only the supported specification version

The controls MUST use the exact string `schema` values `manifest/2.0`, `policy/2.0` and `trust/2.0` in their respective files. The reader SHALL reject other majors, other minors, numeric versions, missing discriminators and 1.x snapshots. It MUST NOT infer a plan, convert aggregate evidence or fall back to a legacy comparison.

#### Scenario: Version spelling is part of the contract

- **WHEN** the policy omits `schema`, uses `2`, `"2.0"`, `"policy/02.0"`, `"policy/2.0 "` or `"policy/2.0.0"`, or is a spec 1.0 baseline
- **THEN** the control is invalid even if recognizable fields or matching means are present.

#### Scenario: Future fields cannot hide a version mismatch

- **WHEN** a policy says `"schema":"policy/2.1"` and contains a new root key
- **THEN** it remains invalid even after removing the new key; an unsupported major such as `policy/3.0` also fails.

### Requirement: Require closed objects and report the first schema problem

Every control object, including nested records, SHALL have exactly its listed own fields. The first structural problem rejects that entire control; independent input findings MUST survive. Null is valid only where specified and never permits omission. Lists MUST be JSON arrays of the specified elements. Native objects and embedded native values follow their reader's shape instead.

#### Scenario: Optional-looking metadata is still required

- **WHEN** the reference receipt omits its `profile` but the manifest already names the producer and version
- **THEN** the receipt is invalid; the reader cannot borrow required collection metadata from the plan.

#### Scenario: Native fields retain their native shape

- **WHEN** an assertion or variables object in a selector contains additional legitimate native fields
- **THEN** those fields participate in the selector, not the closed control key check.

#### Scenario: Hidden control extension

- **WHEN** the policy includes an extra root key, a nested rule adds `weight`, or an exception lacks `reviewId`
- **THEN** the whole policy is invalid; no rule from it grants an allowance or exception.

### Requirement: Do not require replacement permission for creation

`record <reference-file> --treatment <name>` MUST create only a new `policy.proposed.json` in the protected working directory, exclusively, after successful preparation. It MUST NOT overwrite or follow an existing destination, leave a partial successful proposal, install a policy or change the reference. Failure SHALL preserve an existing destination, including one created concurrently.

#### Scenario: The destination does not exist

- **WHEN** the reference, manifest and explicit rules permit preparation and `policy.proposed.json` does not exist
- **THEN** `record` can create it without replacement permission.

#### Scenario: Two writers

- **WHEN** two recordings target the same initially absent destination
- **THEN** at most one creates it; a losing writer cannot replace or remove the winner's bytes.

#### Scenario: Existing proposal or link

- **WHEN** an existing proposal is byte-identical or the destination is a link to another file
- **THEN** creation fails without an unchanged-success shortcut or modification of either file.

## ADDED Requirements

### Requirement: Enforce exact control values and full byte digests

Control strings MUST be nonempty unless the native shape states otherwise. Field names, identifiers, enum values and treatment names compare exactly, with no aliases, implicit rules or coercion. Every slot `id` is exactly 32 lowercase hexadecimal characters. Every SHA-256 field is exactly 64 lowercase hexadecimal characters. File hashes SHALL cover every original byte, including whitespace, not reserialized JSON.

#### Scenario: Invalid id or digest

- **WHEN** an id is uppercase or 31 characters long, or a digest is abbreviated or prefixed by `sha256:`
- **THEN** the reader refuses it rather than converting, padding or truncating it.

#### Scenario: An empty treatment is not a default

- **WHEN** a policy has `referenceTreatment` equal to the empty string
- **THEN** the reader refuses it rather than deriving a name from the reference filename.

### Requirement: Pin one collection profile in the manifest

The manifest MUST pin exactly `promptfoo@0.125.1` with results version 3 or `deepeval@4.3.3` with a single-turn full run. Collection evidence MUST bind that profile on each side. Neither an export label nor an absent native version can authorize another profile, an aggregate summary or a wrapper.

#### Scenario: Missing version evidence

- **WHEN** a DeepEval report looks compatible but the collection cannot attest the pinned producer profile
- **THEN** the verifier cannot admit it on the strength of its fields alone.

#### Scenario: Wrong profile declared

- **WHEN** a manifest uses just `promptfoo`, an unpinned version range, a singleton array containing a valid profile or a conversational DeepEval profile
- **THEN** it is invalid even if the files contain matching scores.

### Requirement: Preserve decimal tokens and test integer values exactly

The reader SHALL retain the original spelling and exact decimal value of every JSON number. Numeric equality, ordering, integrality and range MUST NOT depend on binary conversion. Counts and integer allowances MUST be integral by value. Only native summary reconciliation may reproduce producer floating-point arithmetic. The parser MUST reject non-JSON numbers; it MUST NOT treat strings or Booleans as numbers.

#### Scenario: Equivalent values and a distinct decimal

- **WHEN** a selector contains `1`, `1.0`, `1e0` or `1.00000000000000001`
- **THEN** the first three compare equal but not the fourth; a fractional allowance does not become integral by conversion.

### Requirement: Serialize deterministic, lossless policy proposals

For identical proposal inputs and treatment, `record` SHALL serialize the same complete UTF-8 policy proposal, preserving rule order, string values and exact numeric spellings without adding time or run metadata. The proposed bytes MUST decode as a policy under the same limits; escaping MUST protect JSON delimiters and control characters. Serialization is not permission to reserialize inputs before hashing.

#### Scenario: Precise rule survives preparation

- **WHEN** a rule uses a predicate minimum of `0.80000000000000001` and an escaped quote in its unit
- **THEN** decoding the proposal recovers the exact number spelling and unit; preparing identical inputs in a fresh directory produces identical policy bytes.

#### Scenario: Native refusal details are not policy data

- **WHEN** preparation succeeds for a reference containing a native scorer error
- **THEN** the policy binds the reference bytes but does not copy scores, refusal text, findings or metadata into the proposal.

### Requirement: Bound local reads and compare the bytes that were verified

The reader SHALL take one bounded snapshot of each local regular input file. It MUST enforce the limits below before unbounded allocation and during reading, hashing and decoding the same bytes used for extraction. It MUST NOT reopen a path for a second interpretation. Exceeding any cap gives `limit`, never truncation, 1.x fallback or partial acceptance.

#### Scenario: Independent byte ceilings

- **WHEN** a valid native file reaches 8,388,608 bytes or a control including a proposal input or output reaches 1,048,576 bytes
- **THEN** size alone does not reject it; adding one whitespace byte to either file gives `limit` on the affected side.

#### Scenario: Independent structural ceilings

- **WHEN** a JSON file reaches 32 nested containers (root container at depth 1) or 100,000 values (including root and containers but not member names) with other limits satisfied
- **THEN** that limit permits it; depth 33 or 100,001 values independently gives `limit`, including in ignored metadata.

#### Scenario: Numeric limits do not substitute for each other

- **WHEN** a numeric token has 64 bytes or an explicit exponent of 64 or -64 within the token limit
- **THEN** those boundaries are allowed; 65 bytes, `1e65` and `1e-65` each give `limit`.

#### Scenario: An input path changes after capture

- **WHEN** the candidate path starts naming different bytes after the reader takes its snapshot
- **THEN** the verifier and reader use the captured bytes together, never one file's hash and the other's observations.

### Requirement: Declare every property and trial independently of the runs

`manifest.json` SHALL be `{schema,suite,revision,profile,required,diagnostic}` for one suite and revision. `suite` and `revision` are strings. `required` and `diagnostic` are disjoint lists with at least one required slot and at most 512 slots combined. A slot is exactly `{id,caseId,caseRevision,subject,metric,assertionId,predicateSha256,trial,scorer,version,selector}`. Every field except `selector` is a string.

#### Scenario: Maximum inventory

- **WHEN** 511 required slots and one diagnostic have distinct identities and selectors
- **THEN** the size is admissible; another diagnostic gives `limit`, and an inventory with only diagnostics is invalid.

### Requirement: Give each slot three unique identifiers

Across both arrays, each id, each identity tuple (all slot fields except `id` and `selector`) and each structural selector MUST independently be unique. The verifier MUST NOT derive them from order, a joined display string, native row id or the first export it sees. `predicateSha256` identifies the reviewed predicate/scorer definition, not sample outcomes. `subject` is a stable comparison group, not the treatment or answer.

#### Scenario: A treatment changes without a new subject

- **WHEN** two treatments produce different answers for the same declared subject, case, property and trial
- **THEN** their generated row ids and answers do not change the slot or the digest of its reviewed definition.

#### Scenario: Collisions across roles

- **WHEN** a diagnostic duplicates a required id, reuses its full tuple under another id and selector, or reuses its selector under another tuple
- **THEN** each collision independently invalidates the manifest, even if no diagnostic is collected.

### Requirement: Define structural selectors for the pinned native profiles

The manifest SHALL use exactly one profile-specific selector per slot. Structural equality ignores object member order, preserves array order and types, and compares decoded strings exactly and numbers by exact decimal value. The control MUST match the native metric to `slot.metric`.

#### Scenario: Promptfoo component with or without a label

- **WHEN** a slot identifies a Promptfoo component
- **THEN** its selector MUST be `{provider,vars,assertion}` with `provider` exactly `{id,label}` from the native provider, using null for an absent label.
- **AND** `vars` is the full `testCase.vars` object and `assertion` the complete component assertion object including its `metric` and any native definition or weight fields. Neither answer nor prompt index participates.

#### Scenario: DeepEval observation with or without expected output

- **WHEN** a slot identifies a single-turn DeepEval observation
- **THEN** its selector MUST be `{input,expectedOutput,metric}` with native input and expected output (null if absent, distinct from an empty string) and `metric` exactly `{name,threshold,strictMode}` from the native metric name, numeric threshold and Boolean strict mode.
- **AND** a missing threshold on a score-only observation is represented by null, never an invented passing threshold. A unique missing-verdict association under the reader contract is not a scored match.

#### Scenario: Equal structures are not independent selectors

- **WHEN** two selectors differ only in member order, escaped spelling of the same text or the spelling `0.50` versus `5e-1`
- **THEN** they collide; changing array order, string case, a trailing space or the Unicode normalization form instead changes identity.

#### Scenario: Conflicting metric declarations

- **WHEN** the protected slot names `format` but its assertion metric or DeepEval metric name is `accuracy`
- **THEN** the plan is invalid before either export is compared.

### Requirement: Distinguish trials without using outcomes

Repeated trials of a property MUST have explicit distinct native discriminators matching the declared `trial`: Promptfoo `vars.trial`, or a DeepEval input suffix such as ` [trial=t2]`. A singleton still needs a declared trial but does not need a synthetic native field. Cases, subjects and properties sharing a metric MUST remain distinguishable without a comparison outcome.

#### Scenario: Indistinguishable repeats

- **WHEN** a plan names `t1` and `t2` but supplies no native trial discriminator, or binds `t2` to the explicit discriminator for `t1`
- **THEN** the plan is invalid; two array positions or two generated run ids cannot repair it.

### Requirement: Pin the complete policy and all explicit rules

`policy.json` MUST be `{schema,manifestSha256,referenceSha256,referenceTreatment,rules,exceptions}`. `referenceTreatment` is a string. `rules` is an array containing exactly one rule per required id and none for diagnostics or other ids. Each rule is exactly `{id,class,predicate,unit,range,direction,bound,allowedLoss}`. `class` is `hard` or `noncritical`. The hard bound applies to either class, separately from the predicate.

#### Scenario: Complete rule coverage

- **WHEN** `rules` omits one required id, repeats another, includes a diagnostic or names an unknown id
- **THEN** each defect gives an invalid plan; matching the expected list length is insufficient.

### Requirement: Declare numeric scales, predicates and limits

For numeric rules, `unit` MUST be a nonempty string other than `bit` and `range` an inclusive two-number interval `[lo,hi]` in ascending order. `predicate` and `bound` each contain only a numeric `min` for `higher` or `max` for `lower`. Both values MUST lie in range. Either may be stricter. `allowedLoss` is a nonnegative integer count of millionths of `unit`, not a percentage or native-unit fraction.

#### Scenario: Direction and scale errors

- **WHEN** a latency rule uses `lower` with `min`, uses both bound keys, gives an inverted range, places a predicate or bound outside the scale or omits `unit`
- **THEN** each rule is invalid; the verifier cannot infer a direction from the metric name or repair it by flipping scores.

#### Scenario: Zero is an explicit decision

- **WHEN** a lower-is-better failure rate has maximum predicate 0.5, ceiling 0.5, range [0,1] and zero allowance
- **THEN** the plan accepts it and a consistent score of 0 passes; an omitted allowance is not equivalent to zero.

#### Scenario: Exact millionths only

- **WHEN** the operator permits a loss of 0.02 units
- **THEN** `allowedLoss` is 20000; 0.0200005 units would need 20000.5, which the verifier rejects without rounding. Negative and quoted allowances are also invalid.

### Requirement: Define binary rules and reconcile native thresholds

For a `boolean` string predicate, `unit` MUST be `bit`, `range` `[0,1]`, `direction` `higher` and `allowedLoss` 0. `bound` MUST be exactly `{"min":1}` for hard and `{"min":0}` for noncritical. Where present, a numeric native threshold MUST equal the reviewed predicate value; a Boolean native threshold MUST separate 0 from 1 consistently with bit verdicts. No case or group threshold substitutes for an assertion predicate.

#### Scenario: A case pass conceals a different numeric threshold

- **WHEN** an assertion declares threshold 0.75 instead of its reviewed numeric minimum of 0.80 and the case passes
- **THEN** the case verdict cannot reconcile that discrepancy.

#### Scenario: Do not weaken a hard bit

- **WHEN** a hard Boolean uses a zero floor, a positive allowance, a non-bit unit or the `lower` direction
- **THEN** the control is invalid, not a weighted version of a hard check.

### Requirement: Protect the collection and review authority outside candidate control

The trusted launcher MUST protect the executable, working directory, fixed controls, reference, collection receipts, review history, environment and expected treatment argument. Only candidate native bytes may be untrusted. `check` SHALL load `manifest.json`, `policy.json` and `evals-trust.json` from that directory. It MUST NOT take control paths, proof, trust roots or policy overrides from the candidate, flags or environment.

#### Scenario: The candidate supplies its own authority

- **WHEN** a job runs the gate from the candidate checkout or generates its trust records from untrusted reports
- **THEN** the job violates the trust boundary. This offline allow-list is not a signature service; file hashing cannot detect replacement of the authority itself.

#### Scenario: A subject not distinguishable from native fields

- **WHEN** a collector knows that a different subject produced a DeepEval report with the same native selectors
- **THEN** it MUST NOT attest the reviewed ids for that collection. Identical report bytes alone cannot prove the subject; absent a matching receipt the candidate fails binding.

### Requirement: Declare the offline trust anchor and collection receipts

`evals-trust.json` MUST be `{schema,manifestSha256,policySha256,referenceFile,reference,candidates,approvals}`. `referenceFile` is one plain relative filename in the same directory. `reference` is one receipt and `candidates` an array of receipts. Each receipt MUST be exactly `{sha256,treatment,profile,scorers,errors}`. `treatment` is the protected collection's name, `profile` its pinned producer.

#### Scenario: Unsafe reference path

- **WHEN** `referenceFile` is `.`, `..`, an absolute path or any name containing a path separator such as `../good.json`
- **THEN** it cannot direct a trusted reference read, even if the file would hash correctly.

#### Scenario: Forged collection evidence

- **WHEN** an export embeds its own receipt, error list or review id but lacks a matching protected candidate receipt
- **THEN** the verifier reports candidate `binding` and does not use the embedded evidence.

### Requirement: Attest actual scorers and confirmed throws by slot

`scorers` MUST list exactly one `{id,scorer,version,caseRevision,predicateSha256}` per reviewed slot including diagnostics. These strings attest the actual collection for that id and its trial. `errors` MUST list unique reviewed slot ids for confirmed scorer throws that the producer represents like grades, empty when none. Neither a candidate declaration nor a zero score can add an id to it.

#### Scenario: No implicit empty error list

- **WHEN** a receipt omits `errors`, lists a foreign id or repeats an id
- **THEN** it cannot serve as valid evidence; a present empty array explicitly attests no such throws.

### Requirement: Verify control and side bindings before use

The verifier SHALL validate the trust anchor, match the exact manifest and policy byte hashes to it and the manifest hash to the policy, then validate inventory and rules before using any selector, id, exception or decision. Missing, invalid, over-limit or mismatched controls block use of the affected plan. Digest mismatch gives control `binding`. Independent file and proof defects MUST survive.

#### Scenario: Inventory and policy replaced together

- **WHEN** a reduced manifest and matching policy omit format despite the unchanged trust anchor
- **THEN** control `binding` blocks before the substituted list can grant coverage or supply result ids.

### Requirement: Bind each native file to the intended collection

The verifier MUST bind the named reference bytes to both `referenceSha256` and the reference receipt `sha256`, and the reference treatment to both policy and receipt. A present candidate MUST match exactly one protected receipt by expected treatment and exact byte hash. No first-match, latest-file or other-treatment fallback is allowed.

#### Scenario: An older candidate still has a receipt

- **WHEN** a CI job collects a new candidate under the same treatment
- **THEN** CI MUST pin only the receipt for that collection, not a history of acceptable candidates. Local comparisons may list separate receipts under distinct reviewed treatment names.

#### Scenario: Reference bytes differ by one space

- **WHEN** the reference is missing, has one appended space, or matches both hashes but lacks the authorized reference treatment
- **THEN** the result is INVALID with reference `missing`, `binding` or `provenance` respectively; restoring the reviewed bytes and treatment clears those defects.

#### Scenario: Missing versus unbound candidate

- **WHEN** the candidate file does not exist and has no receipt
- **THEN** the candidate has a single file-level `missing`, giving INCOMPLETE in an otherwise valid check, not one gap per slot.
- **AND** a present candidate without a matching digest and treatment instead gives file-level `binding` and INVALID, even if the same bytes were approved for another treatment.

### Requirement: Verify actual bindings for every reviewed slot

On each byte-bound side the verifier MUST require the pinned profile and compare each slot's proof independently. Missing proof gives `provenance`; a changed scorer or version gives `scorer-mismatch`, changed case revision `revision-mismatch`, changed predicate digest `definition-mismatch`. Duplicate or unknown proof cannot authorize a slot. Block affected slots without fabricating coverage or discarding independently usable evidence.

#### Scenario: Missing proof for just one trial

- **WHEN** the candidate is byte-bound but its receipt omits the record for required trial `t2`
- **THEN** `provenance` names only that reviewed id; the verifier cannot copy the `t1` record, and comparison can still examine independently proven `t1`.

### Requirement: Require independent approval for each exact failed predicate

`exceptions` MUST be an explicit array of `{id,reviewId}`. Each entry may name only one required noncritical id with a known failed reference predicate. Each target occurs at most once. `approvals` in the protected trust anchor MUST be an array of `{reviewId,manifestSha256,referenceSha256,id,predicateSha256}` records. A `reviewId` is a nonempty string with one immutable binding in protected history. Old unused approvals may remain.

#### Scenario: Evidence alone cannot grant an exception

- **WHEN** a known noncritical reference failure has a matching approval but no matching policy exception
- **THEN** it remains `unapproved`; no label, wildcard, count, quota, command option or self-asserted review authorizes a failure.
- **AND** no approval can excuse a hard breach, missing observation, error, duplicate, drift or contradiction.

#### Scenario: Illegal targets

- **WHEN** the policy names an unknown, diagnostic, hard, repeated, passing or unavailable target
- **THEN** each is a control `exception` at the reviewed id if known or null otherwise, not a granted waiver; a hard failure still blocks.

### Requirement: Distinguish missing review proof from a changed binding

After rejecting illegal targets the verifier SHALL resolve each eligible `reviewId` independently. No trusted proof gives control `unverified-approval`; disagreement with any current manifest hash, exact reference hash, target id or predicate digest gives control `stale-approval`. Only a full match grants the exception. In either proof failure the known noncritical failure remains reference `unapproved`.

#### Scenario: Withheld proof versus stale proof

- **WHEN** a policy copies a former Kenya review after predicate revision and the old record is withheld
- **THEN** the result includes `unverified-approval` and reference `unapproved`; restoring the authentic old record changes the former to `stale-approval`, not to approval.

#### Scenario: Any coordinate binds independently

- **WHEN** a trusted record differs only in manifest hash, reference hash, slot id or predicate digest
- **THEN** each single change makes the review stale even if policy and receipt hashes otherwise verify and the same score recurs.

#### Scenario: Fresh review after a definition change

- **WHEN** the operator reviews the revised controls and exact reference, keeps the old unused record and supplies a new review id with the matching four coordinates
- **THEN** the persisting authorized failure can pass as outstanding; assigning a second binding to the old review id is invalid.

### Requirement: Prepare a policy without promoting it

`record` SHALL read the fixed manifest, the explicit `rules.json` array and the supplied reference in the same bounded manner as `check`. It MUST validate the same plan, bind the manifest and reference byte digests, set `referenceTreatment` from the requested name, copy the exact rules and emit `exceptions: []` under `policy/2.0`. This prepares a proposal only, not verified provenance, reference admission or a check result.

#### Scenario: A proposed reference improves a previous result

- **WHEN** an operator prepares a proposal after a better run
- **THEN** neither command may silently update trust or promote the improvement. A human promotion MUST review and protect the matching inventory, policy, reference, receipts and any individual approvals together.

#### Scenario: Failed reference is not automatically excused

- **WHEN** a new proposal is prepared for an export containing a failed noncritical check
- **THEN** the proposal contains no waiver and the operator receives `PROPOSED`, not PASS; the failure still needs independent review before admission.

#### Scenario: Invalid plan cannot produce a proposal

- **WHEN** `rules.json` omits a required rule, supplies an invalid allowance or the combined inventory exceeds 512
- **THEN** preparation fails without creating a policy proposal or modifying the installed controls.

## REMOVED Requirements

### Requirement: Match the source tool and shape

**Reason**: An optional producer version in snapshot metadata cannot prove collection identity.
**Migration**: Operators MUST pin the profile and prove it for both files with protected receipts.

#### Scenario: Familiar shape without proof

- **WHEN** the only source evidence is a 1.x `tool`, `toolVersion` and `shape` object
- **THEN** it cannot authorize the export even when `toolVersion` names the pinned version.

### Requirement: Preserve parsed numeric values and integer checks

**Reason**: Binary conversion can turn a fractional value into an integer or erase a predicate crossing.
**Migration**: Readers MUST preserve the original decimal token and check integrality exactly.

#### Scenario: Fractional millionth above an integer

- **WHEN** an allowance is `1.00000000000000001`
- **THEN** the plan is invalid even if binary conversion would produce 1.

### Requirement: Produce deterministic, round-trippable JSON

**Reason**: The 1.x serialized aggregate snapshot is no longer an accepted control.
**Migration**: Recording SHALL serialize a deterministic policy proposal instead.

#### Scenario: No embedded summary

- **WHEN** an operator supplies a complete native reference
- **THEN** the proposal binds its bytes without adding an aggregate snapshot.

### Requirement: Apply schema checks in a fixed order

**Reason**: The old order assumes one aggregate snapshot.
**Migration**: Control dependencies MUST govern verification instead.

#### Scenario: Two incorrect bindings

- **WHEN** both native byte bindings fail under valid controls
- **THEN** the verifier reports both sides, not just the first mismatch.

### Requirement: Validate metric entries before sorting them

**Reason**: Rules are no longer a sortable metric dictionary.
**Migration**: Each rule MUST name a required id exactly once.

#### Scenario: Duplicate entry

- **WHEN** duplicate rules appear in opposite orders
- **THEN** both orders fail rather than selecting a winner.

### Requirement: Distinguish source lookup from a string type check

**Reason**: `source` no longer selects a reader.
**Migration**: Operators MUST pin an exact profile.

#### Scenario: Legacy source

- **WHEN** only the old source object identifies the producer
- **THEN** it cannot authorize a reader.

### Requirement: Store a real UTC instant

**Reason**: A timestamp cannot prove a collected reference.
**Migration**: The policy MUST pin exact reference bytes.

#### Scenario: No timestamp substitution

- **WHEN** an export claims the expected date but changes the reference bytes
- **THEN** binding fails.

### Requirement: Check the calendar without normalizing the instant

**Reason**: The policy has no recorded-at field.
**Migration**: Policy authors MUST omit legacy calendar fields.

#### Scenario: Legacy date

- **WHEN** a control adds a valid UTC recording date
- **THEN** the extra member is invalid, not normalized.

### Requirement: Preserve a case count and a reproducible digest

**Reason**: Equal case counts can hide property omissions.
**Migration**: Operators MUST declare each required property and trial.

#### Scenario: Unchanged case count

- **WHEN** all countries remain but format is absent
- **THEN** the case count cannot supply format coverage.

### Requirement: Select case identities by reader

**Reason**: The export cannot define its own expected population.
**Migration**: Both readers MUST use the protected inventory.

#### Scenario: Absent in both

- **WHEN** both sides omit a reviewed case
- **THEN** it remains required on both sides.

### Requirement: Canonicalize and hash the case identities

**Reason**: A digest of sorted names does not bind an exact file.
**Migration**: File digests MUST cover original bytes.

#### Scenario: Reformatted manifest

- **WHEN** an editor reorders equivalent JSON members
- **THEN** structural equality does not preserve the manifest byte hash.

### Requirement: Validate each metric independently

**Reason**: An isolated metric cannot establish trial coverage.
**Migration**: Rule validation MUST include inventory membership.

#### Scenario: Unknown rule

- **WHEN** a valid numeric rule targets an undeclared slot
- **THEN** the plan is invalid.

### Requirement: Require all three numeric metric fields

**Reason**: Mean, sample count and tolerance cannot encode individual verdicts.
**Migration**: Operators MUST supply original exports and explicit rules.

#### Scenario: Complete old metric

- **WHEN** all three old fields are present without trial evidence
- **THEN** no reference can be admitted.

### Requirement: Carry tolerances only for surviving keys from the same tool

**Reason**: Shared names do not justify reusing allowances.
**Migration**: Each plan MUST state allowances explicitly.

#### Scenario: Surviving name

- **WHEN** the metric name survives a definition change
- **THEN** recording cannot inherit its previous tolerance.

### Requirement: Require an explicit tolerance for every gap

**Reason**: Filling metric gaps is not rule authoring.
**Migration**: Every required id MUST have a complete rule before recording.

#### Scenario: New check

- **WHEN** an operator supplies only a tolerance for a new index
- **THEN** preparation cannot fill in a predicate or bound.

### Requirement: A tolerance argument cannot override a carried decision

**Reason**: There are no carried decisions or tolerance arguments.
**Migration**: Changing an allowance MUST go through policy review.

#### Scenario: Command override

- **WHEN** a caller supplies a tolerance override
- **THEN** the invocation cannot change the reviewed rule.

### Requirement: Keep original numeric precision when tolerances agree

**Reason**: No old snapshot participates in preparation.
**Migration**: Proposal precision MUST come from the new rules.

#### Scenario: Equivalent prior tolerance

- **WHEN** a legacy snapshot contains a numerically equivalent value
- **THEN** it cannot influence the proposed decimal spelling.

### Requirement: Serialize fields and keys in a stable order

**Reason**: Legacy snapshot field order and metric sorting have no policy equivalent.
**Migration**: Preparation MUST preserve the supplied rule order.

#### Scenario: Descending ids

- **WHEN** a rules array lists larger ids first
- **THEN** the proposal does not reorder it by metric.

### Requirement: Escape non-printable characters as JSON

**Reason**: The old snapshot's exact escape style is not a trust signal.
**Migration**: The proposal MUST use valid, round-trippable JSON; public results use only closed values.

#### Scenario: Escaped text

- **WHEN** a legal unit contains an escaped newline
- **THEN** it remains data in the proposal and never becomes a public output line.

### Requirement: Avoid rewriting equivalent snapshots

**Reason**: Preparation does not update an installed snapshot.
**Migration**: Operators MUST provide an unused proposal destination.

#### Scenario: Equal policy already installed

- **WHEN** the installed policy matches a newly proposed policy
- **THEN** recording still targets only the new proposal file.

### Requirement: Preserve original bytes on an unchanged record

**Reason**: Recording has no unchanged-success state.
**Migration**: An existing proposal MUST block creation.

#### Scenario: Identical proposal

- **WHEN** the target already contains the desired proposal
- **THEN** recording fails without touching it.

### Requirement: Preview a change before replacing an existing baseline

**Reason**: No product operation replaces a reviewed baseline.
**Migration**: Operators MUST review the separate proposal before promotion.

#### Scenario: Different reference

- **WHEN** recording proposes a changed reference hash
- **THEN** the installed policy remains in force.

### Requirement: Describe proposed metric edits in key order

**Reason**: Preparation no longer computes an aggregate edit list.
**Migration**: Reviewers MUST inspect the proposed rules and bindings.

#### Scenario: Changed allowance

- **WHEN** a proposed rule changes its allowance
- **THEN** the proposal records it without generating a metric-key preview.

### Requirement: Write through an exclusive temporary sibling

**Reason**: Replacing a destination by rename could overwrite a different proposal.
**Migration**: Final proposal creation MUST be exclusive.

#### Scenario: Late competing create

- **WHEN** another writer creates the destination first
- **THEN** the existing proposal wins.

### Requirement: Preserve the original write or rename error

**Reason**: Native filesystem errors may expose paths and untrusted data.
**Migration**: Recording MUST expose only a safe failure.

#### Scenario: Destination cannot be written

- **WHEN** creation fails for a permission error
- **THEN** the command fails without a raw path or stack trace.

### Requirement: Limit replacement permission to the snapshot already read

**Reason**: No replacement authorization exists in the new workflow.
**Migration**: The checker MUST operate read-only and recording may only create a proposal.

#### Scenario: Existing approved snapshot

- **WHEN** an operator requests replacement of the installed policy
- **THEN** the tool cannot grant or perform that replacement.
