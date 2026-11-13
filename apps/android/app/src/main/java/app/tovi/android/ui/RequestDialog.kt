package app.tovi.android.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.DialogProperties
import app.tovi.android.data.PendingRequest
import kotlinx.coroutines.delay

/** How long the core waits for an answer before declining (tovi-core `APPROVAL_TIMEOUT`) */
const val REQUEST_TIMEOUT_MS = 60_000L

/**
 * Asks the user to allow a pairing or an incoming file. Unanswered requests expire after 60 s;
 * a quiet countdown says so, rather than the dialog vanishing unexplained.
 */
@Composable
fun RequestDialog(request: PendingRequest, arrivedAt: Long, onRespond: (requestId: ULong, allow: Boolean) -> Unit) {
  val (title, body, labels) =
    when (request) {
      is PendingRequest.Pairing ->
        Triple(
          "Pair with ${request.deviceName}?",
          "${platformLabel(request.platform)} device ${request.shortId} wants to pair. Only allow it if you just showed it this phone's code.",
          "Allow" to "Cancel",
        )
      is PendingRequest.IncomingFile ->
        Triple(
          "Receive a file?",
          "${request.deviceName} wants to send ${request.fileName} (${formatBytes(request.fileSize)}).",
          "Accept" to "Decline",
        )
    }

  var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
  LaunchedEffect(request.requestId) {
    while (true) {
      now = System.currentTimeMillis()
      delay(1_000)
    }
  }
  val secondsLeft = ((arrivedAt + REQUEST_TIMEOUT_MS - now) / 1000).coerceAtLeast(0)

  AlertDialog(
    // Answering is required: dismissing by tapping outside would leave it pending
    onDismissRequest = {},
    properties = DialogProperties(dismissOnClickOutside = false),
    title = { Text(title) },
    text = {
      Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(body)
        Text(
          "Declined automatically in $secondsLeft s",
          style = MaterialTheme.typography.bodySmall.merge(TextStyle(fontFeatureSettings = "tnum")),
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
      }
    },
    confirmButton = { TextButton(onClick = { onRespond(request.requestId, true) }) { Text(labels.first) } },
    dismissButton = { TextButton(onClick = { onRespond(request.requestId, false) }) { Text(labels.second) } },
  )
}
