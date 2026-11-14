//! Errors as people read them.
//!
//! Errors inside the core carry their whole cause chain, down to OS error
//! codes and protocol frame names: right for logs, wrong for a dialog. Every
//! place an error leaves the core for a person (events, saved history, the
//! desktop commands, the Android bindings) passes it through [`describe`], so
//! both apps say the same plain sentence for the same failure.
//!
//! Matching is on the error text, because some errors are flattened to text
//! before they reach a boundary (the send path, history rows saved by older
//! versions) and the receiving device's refusal reason arrives as text. The
//! phrases matched are this crate's own messages, kept in step by the tests
//! below. A sentence produced here never matches a rule again, so describing
//! twice is harmless.

use crate::transfer::{ConnectionLost, SourceChanged};

const CONNECTION_FAILED: &str =
    "The connection to the other device failed. Check that both are on the same network and try again.";
const CONNECTION_LOST: &str =
    "The connection dropped and didn't come back. Send the file again to pick up where it left off.";
const SOURCE_CHANGED: &str =
    "The file changed after sending started, so it can't be resumed. Send it again.";
const PROTOCOL: &str =
    "Something went wrong talking to the other device. Make sure both have the latest TOVI, then try again.";
const DAMAGED: &str = "The file was damaged on the way and was discarded. Try sending it again.";
const INVALID_CODE: &str =
    "That isn't a valid TOVI pairing code. Copy it again from the other device.";

/// A plain sentence for showing `e` to a person. The full chain is logged.
pub fn describe(e: &anyhow::Error) -> String {
    let message = if e.downcast_ref::<ConnectionLost>().is_some() {
        CONNECTION_LOST.to_string()
    } else if e.downcast_ref::<SourceChanged>().is_some() {
        SOURCE_CHANGED.to_string()
    } else {
        describe_text(&format!("{e:#}"))
    };
    tracing::debug!("{e:#} (shown as: {message})");
    message
}

/// [`describe`] for an error that is already text: `{e:#}` output, a saved
/// history row, or a reason sent by the other device
pub fn describe_text(raw: &str) -> String {
    let raw = raw.trim();
    // OS messages vary in case between platforms; this crate's own are lowercase
    let os = raw.to_lowercase();
    let os_has = |s: &str| os.contains(s);
    let has = |s: &str| raw.contains(s);

    // Pairing
    if has("pairing code was already used or has expired") {
        return "This pairing code was already used or has expired. Ask for a new one.".into();
    }
    if has("this pairing code has expired") {
        return "This pairing code has expired. Ask for a new one.".into();
    }
    if has("unsupported pairing code version") {
        return "This pairing code is from a different version of TOVI. Update both devices and try again."
            .into();
    }
    if has("not a TOVI pairing code")
        || has("corrupt pairing code")
        // "pairing code has 9 endpoints": anchored on " endpoints" so it can't
        // catch "This pairing code has expired" from this module
        || (has("pairing code has ") && has(" endpoints"))
        || has("invalid desktop key")
        || has("invalid endpoint")
    {
        return INVALID_CODE.into();
    }
    if has("pairing refused") {
        return "The other device declined to pair.".into();
    }
    if has("user declined pairing") {
        return "You declined the pairing request.".into();
    }
    if has("pairing proof from") {
        return "The pairing check failed, so the devices weren't paired. Try again with a new code.".into();
    }

    // Finding the other device
    if has("no usable network address") {
        return "This device isn't connected to a network. Connect to Wi-Fi or Ethernet and try again."
            .into();
    }
    if has("that device is not paired") {
        return "That device isn't paired any more. Pair with it again first.".into();
    }
    if let Some(name) = between(raw, "no known address for ", "; pair again") {
        return format!("TOVI doesn't know where to find {name}. Pair with it again.");
    }
    if let Some(name) = between(raw, "could not reach ", " at its last known address")
        .or_else(|| between(raw, "could not reach ", ": not found on this network"))
    {
        return format!(
            "Couldn't reach {name}. Check that TOVI is open on it and that both devices are on the same network."
        );
    }
    if has("may no longer trust this device") {
        return "The other device turned down the connection. It may have forgotten this device, so pair them again."
            .into();
    }

    // How a transfer ended
    if has("connection lost and could not reconnect") {
        return CONNECTION_LOST.into();
    }
    if has("changed since the transfer started") {
        return SOURCE_CHANGED.into();
    }
    let refused_by_other = has("transfer declined: ") || has("receiver rejected the file");
    if has("transfer declined: declined") {
        return "The other device declined the file.".into();
    }
    if let Some(space) = between(raw, "not enough disk space (", ")") {
        return if refused_by_other {
            format!("The other device doesn't have enough free space for this file ({space}).")
        } else {
            format!("There isn't enough free space on this device for this file ({space}).")
        };
    }
    if has("failed its integrity check") {
        return DAMAGED.into();
    }
    if refused_by_other {
        return "The other device couldn't save the file. Try sending it again.".into();
    }
    if raw.starts_with("declined ") {
        return "You declined this file.".into();
    }

    // Files and folders on this device
    if has("too many files named ") {
        return "The receive folder already has too many files with this name.".into();
    }
    if has(" is not a file") {
        return "Only files can be sent, not folders.".into();
    }
    if has("has no usable file name") {
        return "This file's name can't be used. Rename it and try again.".into();
    }
    if has("the receive folder must be a full path") {
        return "Choose a receive folder using its full path.".into();
    }
    let denied = os_has("permission denied") || os_has("access is denied") || os_has("os error 13");
    if raw.starts_with("opening ") {
        return if os_has("no such file") || os_has("cannot find the") || os_has("os error 2)") {
            "That file no longer exists. It may have been moved or deleted.".into()
        } else if denied {
            "TOVI isn't allowed to read that file.".into()
        } else {
            "TOVI couldn't open that file.".into()
        };
    }
    if raw.starts_with("creating ") || has("saving ") {
        return if denied {
            "TOVI isn't allowed to save to that folder. Choose a different one in Settings.".into()
        } else {
            "TOVI couldn't save to the receive folder. Check that it exists and has free space."
                .into()
        };
    }

    // The conversation with the other device went wrong
    if (has("expected ") && has(", got "))
        || has("chunk ")
        || has("transfer ID already in use")
        || has("superseded by a newer connection")
        || has("does not match the file already received")
    {
        return PROTOCOL.into();
    }
    if [
        "timed out",
        "connection refused",
        "actively refused",
        "connection reset",
        "connection lost",
        "connection aborted",
        "broken pipe",
        "network is unreachable",
        "host is unreachable",
        "no route to host",
    ]
    .iter()
    .any(|s| os_has(s))
    {
        return CONNECTION_FAILED.into();
    }
    if os_has("database") || os_has("sqlite") {
        return "TOVI couldn't read its saved data. Restart TOVI and try again.".into();
    }
    if denied {
        return "TOVI wasn't allowed to do that. Check its permissions and try again.".into();
    }

    sentence(raw)
}

/// The text between `start` and the next `end`, if both are there
fn between<'a>(raw: &'a str, start: &str, end: &str) -> Option<&'a str> {
    let from = raw.find(start)? + start.len();
    let len = raw[from..].find(end)?;
    Some(&raw[from..from + len]).filter(|s| !s.is_empty())
}

/// Unknown error: keep only its outermost message (the part a person can act
/// on, before the causes) and make it a sentence
fn sentence(raw: &str) -> String {
    let head = raw.split(": ").next().unwrap_or(raw).trim();
    if head.is_empty() {
        return "Something went wrong. Try again.".into();
    }
    let mut chars = head.chars();
    let mut out: String = chars
        .next()
        .into_iter()
        .flat_map(char::to_uppercase)
        .collect();
    out.push_str(chars.as_str());
    if !out.ends_with(['.', '!', '?']) {
        out.push('.');
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use anyhow::{anyhow, Context};
    use std::path::PathBuf;

    /// Raw text as the core produces it, and the sentence people should see
    const CASES: &[(&str, &str)] = &[
        (
            "could not reach Office PC at its last known address; is TOVI running there?: connecting to 192.168.1.20:48210: timed out",
            "Couldn't reach Office PC. Check that TOVI is open on it and that both devices are on the same network.",
        ),
        (
            "could not reach Pixel 9: not found on this network; is TOVI running there?: saved addresses: timed out",
            "Couldn't reach Pixel 9. Check that TOVI is open on it and that both devices are on the same network.",
        ),
        (
            "no known address for MacBook; pair again with its code",
            "TOVI doesn't know where to find MacBook. Pair with it again.",
        ),
        (
            "that device is not paired; pair with it first",
            "That device isn't paired any more. Pair with it again first.",
        ),
        (
            "no usable network address; connect to Wi-Fi or Ethernet",
            "This device isn't connected to a network. Connect to Wi-Fi or Ethernet and try again.",
        ),
        ("this pairing code has expired", "This pairing code has expired. Ask for a new one."),
        (
            "the other device refused the connection: this pairing code was already used or has expired. Ask for a new code.: closed",
            "This pairing code was already used or has expired. Ask for a new one.",
        ),
        ("not a TOVI pairing code", INVALID_CODE),
        ("pairing code has 0 endpoints", INVALID_CODE),
        ("corrupt pairing code: Invalid symbol 33, offset 4.", INVALID_CODE),
        ("pairing refused: declined", "The other device declined to pair."),
        ("user declined pairing with Alex's iPhone", "You declined the pairing request."),
        (
            "transfer declined: declined on the other device",
            "The other device declined the file.",
        ),
        (
            "transfer declined: not enough disk space (2400 MB needed, 310 MB free)",
            "The other device doesn't have enough free space for this file (2400 MB needed, 310 MB free).",
        ),
        (
            "refused transfer offer: not enough disk space (2400 MB needed, 310 MB free)",
            "There isn't enough free space on this device for this file (2400 MB needed, 310 MB free).",
        ),
        (
            "receiver rejected the file: file failed its integrity check",
            DAMAGED,
        ),
        (
            "receiver rejected the file: saving C:\\Users\\a\\Downloads\\x.pdf: Access is denied. (os error 5)",
            "The other device couldn't save the file. Try sending it again.",
        ),
        ("chunk 41 failed its integrity check", DAMAGED),
        ("declined holiday.mp4", "You declined this file."),
        (
            "connection lost and could not reconnect: timed out",
            CONNECTION_LOST,
        ),
        (
            "C:\\x\\a.mp4 changed since the transfer started",
            SOURCE_CHANGED,
        ),
        (
            "opening C:\\x\\gone.pdf: The system cannot find the file specified. (os error 2)",
            "That file no longer exists. It may have been moved or deleted.",
        ),
        (
            "opening /home/a/secret: Permission denied (os error 13)",
            "TOVI isn't allowed to read that file.",
        ),
        ("/home/a/photos is not a file", "Only files can be sent, not folders."),
        (
            "creating D:\\Locked: Access is denied. (os error 5)",
            "TOVI isn't allowed to save to that folder. Choose a different one in Settings.",
        ),
        (
            "the receive folder must be a full path, not a relative one",
            "Choose a receive folder using its full path.",
        ),
        (
            "too many files named report.pdf",
            "The receive folder already has too many files with this name.",
        ),
        ("expected TRANSFER_RESPONSE, got HELLO", PROTOCOL),
        ("chunk index 900 out of range", PROTOCOL),
        (
            "the other device refused the connection; it may no longer trust this device: closed by peer",
            "The other device turned down the connection. It may have forgotten this device, so pair them again.",
        ),
        ("sending: connection lost", CONNECTION_FAILED),
        ("handshake: Connection reset by peer (os error 104)", CONNECTION_FAILED),
        ("corrupt transfer row in database", "TOVI couldn't read its saved data. Restart TOVI and try again."),
        // Unknown: outermost message only, as a sentence
        ("something new happened: deep cause: os error 99", "Something new happened."),
    ];

    #[test]
    fn known_failures_read_as_plain_sentences() {
        for (raw, expected) in CASES {
            assert_eq!(describe_text(raw), *expected, "for {raw:?}");
        }
    }

    #[test]
    fn describing_twice_changes_nothing() {
        for (_, sentence) in CASES {
            assert_eq!(describe_text(sentence), *sentence, "for {sentence:?}");
        }
    }

    #[test]
    fn typed_causes_are_found_through_context() {
        let lost =
            anyhow::Error::new(ConnectionLost("timed out".into())).context("sending chunk 3");
        assert_eq!(describe(&lost), CONNECTION_LOST);
        let changed = anyhow::Error::new(SourceChanged(PathBuf::from("a.mp4"))).context("resuming");
        assert_eq!(describe(&changed), SOURCE_CHANGED);
    }

    #[test]
    fn chains_are_read_whole() {
        let e = Err::<(), _>(anyhow!("timed out"))
            .context("could not reach Office PC at its last known address; is TOVI running there?")
            .unwrap_err();
        assert!(describe(&e).starts_with("Couldn't reach Office PC."));
    }

    #[test]
    fn empty_and_odd_input_still_reads_as_a_sentence() {
        assert_eq!(describe_text(""), "Something went wrong. Try again.");
        assert_eq!(
            describe_text("  already a sentence.  "),
            "Already a sentence."
        );
    }
}
