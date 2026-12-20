plugins {
    id("com.android.application")
}

android {
    namespace = "my.ashidtxt.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "my.ashidtxt.app"
        minSdk = 23
        targetSdk = 36
        versionCode = 1
        versionName = "0.1.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }
}
