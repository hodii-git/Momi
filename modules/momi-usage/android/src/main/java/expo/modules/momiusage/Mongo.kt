// TEMPORARY direct database access (owner decision, see the warning in CLAUDE.md). Remove before production.
package expo.modules.momiusage

import com.mongodb.client.MongoClient
import com.mongodb.client.MongoClients
import org.bson.Document
import org.bson.json.JsonMode
import org.bson.json.JsonWriterSettings
import java.security.SecureRandom

object Mongo {
  private var client: MongoClient? = null
  private val json = JsonWriterSettings.builder().outputMode(JsonMode.RELAXED).build()

  @Synchronized private fun client(uri: String) = client ?: MongoClients.create(uri).also { client = it }

  fun run(uri: String, db: String, command: String): String =
    client(uri).getDatabase(db).runCommand(Document.parse(command)).toJson(json)

  fun random(bytes: Int): String = ByteArray(bytes).also { SecureRandom().nextBytes(it) }.joinToString("") { "%02x".format(it) }
}
