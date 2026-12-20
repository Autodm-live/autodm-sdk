plugins {
    `java-library`
    jacoco
    id("com.vanniktech.maven.publish") version "0.33.0"
}

tasks.withType<JavaCompile>().configureEach {
    options.release.set(11)
    options.encoding = "UTF-8"
    options.compilerArgs.addAll(listOf("-Xlint:all,-serial,-processing", "-Werror"))
}

tasks.named<JavaCompile>("compileJava") {
    // Generated models use deprecation-prone Jackson patterns; lint hand-written code strictly, not them.
    options.compilerArgs.removeAll(listOf("-Werror"))
}

repositories { mavenCentral() }

dependencies {
    api("com.fasterxml.jackson.core:jackson-databind:2.18.4")
    api("com.fasterxml.jackson.datatype:jackson-datatype-jsr310:2.18.4")
    api("org.openapitools:jackson-databind-nullable:0.2.13")
    compileOnly("javax.annotation:javax.annotation-api:1.3.2") // @Generated on the models, source-retention only
    compileOnly("com.google.code.findbugs:jsr305:3.0.2") // @Nullable/@Nonnull on the models, not needed at runtime
    testImplementation(platform("org.junit:junit-bom:5.12.2"))
    testImplementation("org.junit.jupiter:junit-jupiter")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.test {
    useJUnitPlatform { excludeTags("live") }
    environment("AUTODM_REPO_ROOT", rootDir.resolve("../..").canonicalPath)
    finalizedBy(tasks.jacocoTestReport)
}

val liveTest by tasks.registering(Test::class) {
    description = "Contract test against the real API. Needs AUTODM_LIVE_API_KEY."
    group = "verification"
    testClassesDirs = sourceSets.test.get().output.classesDirs
    classpath = sourceSets.test.get().runtimeClasspath
    useJUnitPlatform { includeTags("live") }
}

val handWritten = fileTree("build/classes/java/main") { exclude("live/autodm/sdk/model/**") }

tasks.jacocoTestReport {
    dependsOn(tasks.test)
    classDirectories.setFrom(handWritten)
    reports { xml.required.set(true) }
}

tasks.jacocoTestCoverageVerification {
    dependsOn(tasks.test)
    classDirectories.setFrom(handWritten)
    violationRules { rule { limit { counter = "LINE"; minimum = "0.90".toBigDecimal() } } }
}

tasks.check { dependsOn(tasks.jacocoTestCoverageVerification) }

publishing {
    repositories {
        // Distribution through GitHub: GitHub Packages (needs a token to read) and jars attached to the GitHub Release.
        maven {
            name = "GitHubPackages"
            url = uri("https://maven.pkg.github.com/Autodm-live/autodm-sdk")
            credentials {
                username = System.getenv("GITHUB_ACTOR")
                password = System.getenv("GITHUB_TOKEN")
            }
        }
        maven {
            name = "ReleaseDir"
            url = uri(layout.buildDirectory.dir("release-repo"))
        }
    }
}

mavenPublishing {
    // Maven Central is configured but unused until its namespace and secrets exist; signing only runs with a key.
    publishToMavenCentral()
    if (providers.gradleProperty("signingInMemoryKey").isPresent) {
        signAllPublications()
    }
    coordinates("live.autodm", "autodm-sdk", version.toString())
    pom {
        name.set("AutoDM SDK")
        description.set("Official Java SDK for the AutoDM public API and webhooks.")
        url.set("https://github.com/Autodm-live/autodm-sdk")
        licenses { license { name.set("Apache-2.0"); url.set("https://www.apache.org/licenses/LICENSE-2.0") } }
        developers { developer { id.set("autodm"); name.set("AutoDM"); email.set("support@autodm.live") } }
        scm {
            url.set("https://github.com/Autodm-live/autodm-sdk")
            connection.set("scm:git:https://github.com/Autodm-live/autodm-sdk.git")
        }
    }
}
