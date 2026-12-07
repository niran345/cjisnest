package us.cjisnest.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

/** Same scoring and overdue rules as web/src/lib/compliance.js. */
@Service
public class ComplianceService {

    static final int SCAN_EVERY = 90;
    static final int TRAINING_EVERY = 365;

    private final JsonNode catalog;

    public ComplianceService(ObjectMapper mapper) {
        try (InputStream in = new ClassPathResource("controls.json").getInputStream()) {
            this.catalog = mapper.readTree(in);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public JsonNode catalog() {
        return catalog;
    }

    private static String status(JsonNode ws, String id) {
        JsonNode s = ws.path("controls").path(id).path("status");
        return s.isTextual() ? s.asText() : "not_started";
    }

    private static int weight(String pri) {
        return switch (pri) { case "high" -> 3; case "med" -> 2; default -> 1; };
    }

    public int score(JsonNode ws) {
        double have = 0, max = 0;
        for (JsonNode c : catalog.path("controls")) {
            String st = status(ws, c.path("id").asText());
            if ("na".equals(st)) continue;
            int w = weight(c.path("pri").asText());
            max += w;
            if ("implemented".equals(st)) have += w;
            else if ("in_progress".equals(st)) have += w / 2.0;
        }
        return max == 0 ? 100 : (int) Math.round(have / max * 100);
    }

    public static String grade(int s) {
        if (s >= 90) return "Audit ready";
        if (s >= 70) return "Nearly ready";
        if (s >= 40) return "Gaps to close";
        return "High risk";
    }

    public Map<String, Integer> counts(JsonNode ws) {
        Map<String, Integer> m = new LinkedHashMap<>();
        for (String k : new String[] {"not_started", "in_progress", "implemented", "na"}) m.put(k, 0);
        for (JsonNode c : catalog.path("controls")) m.merge(status(ws, c.path("id").asText()), 1, Integer::sum);
        return m;
    }

    private static LocalDate date(JsonNode n) {
        String s = n.isTextual() ? n.asText() : "";
        return s.length() >= 10 ? LocalDate.parse(s.substring(0, 10)) : null;
    }

    /** Number of overdue obligations (control reviews, POA&M targets, training, fingerprints, scans, vendor addenda). */
    public int overdue(JsonNode ws, LocalDate today) {
        int n = 0;
        for (JsonNode c : catalog.path("controls")) {
            String id = c.path("id").asText();
            JsonNode st = ws.path("controls").path(id);
            String s = status(ws, id);
            if ("na".equals(s)) continue;
            int every = c.path("every").asInt(0);
            LocalDate reviewed = date(st.path("reviewed"));
            if (every > 0 && reviewed != null && reviewed.plusDays(every).isBefore(today)) n++;
            LocalDate due = date(st.path("due"));
            if (due != null && !"implemented".equals(s) && due.isBefore(today)) n++;
        }
        for (JsonNode p : ws.path("people")) {
            if (!p.path("active").asBoolean(false)) continue;
            LocalDate trained = date(p.path("trained"));
            LocalDate start = date(p.path("start"));
            if (trained != null ? trained.plusDays(TRAINING_EVERY).isBefore(today) : start != null && start.isBefore(today)) n++;
            if (date(p.path("fingerprint")) == null && start != null && start.isBefore(today)) n++;
        }
        LocalDate lastScan = null;
        for (JsonNode s : ws.path("scans")) {
            LocalDate d = date(s.path("date"));
            if (d != null && (lastScan == null || d.isAfter(lastScan))) lastScan = d;
        }
        if (lastScan != null && lastScan.plusDays(SCAN_EVERY).isBefore(today)) n++;
        for (JsonNode v : ws.path("vendors")) {
            LocalDate r = date(v.path("reviewed"));
            if (v.path("addendum").asBoolean(false) && r != null && r.plusDays(365).isBefore(today)) n++;
        }
        LocalDate audit = date(ws.path("agency").path("auditDate"));
        if (audit != null && audit.isBefore(today)) n++;
        return n;
    }
}
