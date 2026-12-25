```
node capacitor/setup.js
```

winget install EclipseAdoptium.Temurin.17.JDK

In android/app/src/main/AndroidManifest.xml:


```
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS"/>
```

To copy a newly built `dist/` into the existing Android project, run from the repository root:

```
capacitor/scripts/copy_dist_to_android.bat
```
