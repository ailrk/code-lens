// Kotlin on Maven Central (shared/maven.js).
import { maven } from '../shared/maven.js';

export const registry = maven({
  site: 'kotlin', title: 'Kotlin', example: 'org.jetbrains.kotlinx:kotlinx-coroutines-core',
  catalog: {
    'kotlinx': [
      ['org.jetbrains.kotlinx:kotlinx-coroutines-core', 'Coroutines'], ['org.jetbrains.kotlinx:kotlinx-serialization-core', 'Serialization'],
      ['org.jetbrains.kotlinx:kotlinx-datetime', 'Dates and times'], ['org.jetbrains.kotlinx:kotlinx-collections-immutable', 'Persistent collections'],
    ],
    'Libraries': [
      ['io.arrow-kt:arrow-core', 'Typed functional programming'], ['com.squareup.okio:okio', 'I/O, multiplatform'],
      ['io.insert-koin:koin-core', 'Dependency injection'], ['com.github.ajalt.clikt:clikt', 'Command line parsing'],
      ['org.jetbrains.exposed:exposed-core', 'SQL'], ['app.cash.sqldelight:runtime', 'Typesafe Kotlin from SQL'],
    ],
    'Web and networking': [
      ['io.ktor:ktor-server-core', 'Asynchronous web framework'], ['io.ktor:ktor-client-core', 'HTTP client'],
      ['com.squareup.okhttp3:okhttp', 'HTTP client'],
    ],
    'Testing': [
      ['io.kotest:kotest-assertions-core', 'Assertions'], ['io.mockk:mockk', 'Mocks'],
    ],
  },
});
