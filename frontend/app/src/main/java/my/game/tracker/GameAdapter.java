package my.game.tracker;

import android.content.Context;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ArrayAdapter;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import org.json.JSONObject;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;

public class GameAdapter extends ArrayAdapter<JSONObject> {

    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm").withZone(ZoneId.systemDefault());

    public GameAdapter(Context context, List<JSONObject> games) {
        super(context, 0, games);
    }

    @NonNull
    @Override
    public View getView(int position, @Nullable View convertView, @NonNull ViewGroup parent) {
        if (convertView == null) {
            convertView = LayoutInflater.from(getContext())
                    .inflate(R.layout.item_game, parent, false);
        }

        JSONObject game = getItem(position);
        if (game == null) return convertView;

        TextView teams = convertView.findViewById(R.id.teams);
        TextView score = convertView.findViewById(R.id.score);
        TextView details = convertView.findViewById(R.id.details);
        TextView phase = convertView.findViewById(R.id.phase);

        teams.setText(game.optString("homeTeamID") + " vs " + game.optString("awayTeamID"));

        JSONObject points = game.optJSONObject("score");
        score.setText(points != null
                ? points.optInt("home") + " : " + points.optInt("away")
                : "-");

        details.setText("Round " + game.optInt("round") + " · " + formatDate(game.optString("date")));
        phase.setText(formatPhase(game.optInt("phase")));

        return convertView;
    }

    private static String formatDate(String iso) {
        try {
            return DATE_FORMAT.format(Instant.parse(iso));
        } catch (DateTimeParseException e) {
            return iso;
        }
    }

    private static String formatPhase(int phase) {
        return phase == 5 ? "OT" : "Q" + phase;
    }
}