package app.tovi.android.ui

import android.content.ClipData
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.ClipEntry
import androidx.compose.ui.platform.LocalClipboard
import androidx.compose.ui.unit.dp
import androidx.compose.ui.tooling.preview.Preview
import app.tovi.android.data.NodeRepository.Status
import app.tovi.android.theme.TOVITheme
import app.tovi.core.LocalId
import kotlinx.coroutines.launch

@Composable
fun SettingsScreen(
  status: Status,
  autoAccept: Boolean,
  receiveDir: String,
  onAutoAcceptChange: (Boolean) -> Unit,
  modifier: Modifier = Modifier,
) {
  val clipboard = LocalClipboard.current
  val scope = rememberCoroutineScope()
  var copied by remember { mutableStateOf(false) }

  Column(modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
    SectionHeader("Receiving")
    ListItem(
      headlineContent = { Text("Accept files from paired devices automatically") },
      supportingContent = { Text("When off, you'll be asked before each file is saved. New devices always need your approval to pair.") },
      trailingContent = { Switch(checked = autoAccept, onCheckedChange = onAutoAcceptChange, enabled = status is Status.Running) },
    )
    HorizontalDivider()
    ListItem(
      headlineContent = { Text("Received files") },
      supportingContent = { SelectionContainer { Text(receiveDir.ifEmpty { "…" }) } },
    )
    if (status is Status.Running) {
      val id = status.local.deviceId
      SectionHeader("This device")
      ListItem(headlineContent = { Text("Name") }, supportingContent = { Text(status.local.deviceName) })
      HorizontalDivider()
      // The full 64-character ID is a wall of hex; the short form matches what pairing shows,
      // and Copy gives the whole thing
      ListItem(
        headlineContent = { Text("Device ID") },
        supportingContent = { Text("${id.take(8)}…${id.takeLast(4)}") },
        trailingContent = {
          TextButton(
            onClick = {
              scope.launch {
                clipboard.setClipEntry(ClipEntry(ClipData.newPlainText("TOVI device ID", id)))
                copied = true
              }
            }
          ) {
            Text(if (copied) "Copied" else "Copy")
          }
        },
      )
      SectionHeader("Advanced")
      ListItem(headlineContent = { Text("Port") }, supportingContent = { Text("UDP ${status.port}") })
    }
  }
}

@Composable
private fun SectionHeader(text: String) {
  Text(
    text,
    style = MaterialTheme.typography.titleSmall,
    color = MaterialTheme.colorScheme.primary,
    modifier = Modifier.padding(start = 16.dp, end = 16.dp, top = 24.dp, bottom = 4.dp),
  )
}

@Preview(showBackground = true)
@Composable
private fun SettingsScreenPreview() {
  TOVITheme {
    SettingsScreen(
      status = Status.Running(LocalId("ab".repeat(32), "Pixel 9"), 48210),
      autoAccept = true,
      receiveDir = "/storage/emulated/0/Android/data/app.tovi.android/files/Download/TOVI",
      onAutoAcceptChange = {},
    )
  }
}
