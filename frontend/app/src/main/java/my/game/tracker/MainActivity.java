package my.game.tracker;

import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.SoundPool;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.Menu;
import android.view.MenuItem;
import android.widget.Button;
import android.widget.ListView;
import android.widget.Toast;

import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends AppCompatActivity {
    private static final String TAG = "MainActivity";

    private static final String PREFS_NAME = "settings";
    private static final String KEY_DARK_MODE = "dark_mode";

    // Emulator: 10.0.2.2 is your laptop. Physical phone: use the laptop's Wi-Fi IP instead.
    private static final String GAMES_URL = "http://10.0.2.2:3000/api/games/";

    private SharedPreferences prefs;

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private final List<JSONObject> games = new ArrayList<>();
    private GameAdapter adapter;

    private Button refreshButton;

    private SoundPool soundPool;
    private int refreshSoundId;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        applyMode(prefs.getBoolean(KEY_DARK_MODE, false));

        super.onCreate(savedInstanceState);
        WindowCompat.enableEdgeToEdge(getWindow());
        setContentView(R.layout.activity_main);
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom);
            return insets;
        });

        ListView gameList = findViewById(R.id.gameList);
        adapter = new GameAdapter(this, games);
        gameList.setAdapter(adapter);

        AudioAttributes audioAttributes = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_GAME)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
        soundPool = new SoundPool.Builder()
                .setMaxStreams(1)
                .setAudioAttributes(audioAttributes)
                .build();
        refreshSoundId = soundPool.load(this, R.raw.refresh, 1);

        refreshButton = findViewById(R.id.refreshButton);
        refreshButton.setOnClickListener(v -> {
            soundPool.play(refreshSoundId, 1f, 1f, 1, 0, 1f);
            loadGames(true);
        });

        loadGames(false);
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        executor.shutdownNow();
        soundPool.release();
        soundPool = null;
    }

    private void loadGames(boolean userRefresh) {
        refreshButton.setEnabled(false);

        executor.execute(() -> {
            try {
                JSONArray array = new JSONArray(httpGet(GAMES_URL));
                List<JSONObject> result = new ArrayList<>();
                for (int i = 0; i < array.length(); i++) {
                    result.add(array.getJSONObject(i));
                }

                mainHandler.post(() -> {
                    if (isFinishing() || isDestroyed()) return;
                    games.clear();
                    games.addAll(result);
                    adapter.notifyDataSetChanged();
                    refreshButton.setEnabled(true);
                    if (userRefresh) {
                        Toast.makeText(this, "Loaded " + result.size() + " games", Toast.LENGTH_SHORT).show();
                    }
                });
            } catch (Exception e) {
                Log.e(TAG, "Could not load games", e);
                mainHandler.post(() -> {
                    if (isFinishing() || isDestroyed()) return;
                    refreshButton.setEnabled(true);
                    showRefreshFailed(e.getMessage());
                });
            }
        });
    }

    private void showRefreshFailed(String reason) {
        new AlertDialog.Builder(this)
                .setTitle("Refresh failed")
                .setMessage("Could not load games.\n\n" + reason)
                .setPositiveButton("Retry", (dialog, which) -> loadGames(true))
                .setNegativeButton("OK", null)
                .show();
    }

    private static String httpGet(String url) throws IOException {
        HttpURLConnection conn = (HttpURLConnection) URI.create(url).toURL().openConnection();
        conn.setConnectTimeout(5000);
        conn.setReadTimeout(5000);
        try {
            int status = conn.getResponseCode();
            if (status != HttpURLConnection.HTTP_OK) {
                throw new IOException("HTTP " + status);
            }
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                StringBuilder body = new StringBuilder();
                String line;
                while ((line = reader.readLine()) != null) {
                    body.append(line);
                }
                return body.toString();
            }
        } finally {
            conn.disconnect();
        }
    }

    @Override
    public boolean onCreateOptionsMenu(Menu menu) {
        getMenuInflater().inflate(R.menu.options_menu, menu);
        menu.findItem(R.id.dark_mode).setChecked(prefs.getBoolean(KEY_DARK_MODE, false));
        return true;
    }

    @Override
    public boolean onOptionsItemSelected(MenuItem item) {
        if (item.getItemId() == R.id.dark_mode) {
            boolean dark = !prefs.getBoolean(KEY_DARK_MODE, false);
            prefs.edit().putBoolean(KEY_DARK_MODE, dark).apply();
            applyMode(dark);
            return true;
        }
        return super.onOptionsItemSelected(item);
    }

    private void applyMode(boolean dark) {
        AppCompatDelegate.setDefaultNightMode(
                dark ? AppCompatDelegate.MODE_NIGHT_YES : AppCompatDelegate.MODE_NIGHT_NO);
    }
}
