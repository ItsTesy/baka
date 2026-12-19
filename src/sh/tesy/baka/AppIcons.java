package sh.tesy.baka;

enum AppIcons {
    ANIME("anime", "LauncherAnime"),
    CHIBI("chibi", "LauncherChibi"),
    CLASSIC("classic", "LauncherClassic"),
    MONO("mono", "LauncherMono"),
    NIGHT("night", "LauncherNight"),
    PAPER("paper", "LauncherPaper"),
    ROSE_ANIME("rose-anime", "LauncherRoseAnime"),
    ROSE("rose", "LauncherRose"),
    MINT("mint", "LauncherMint");

    final String id;
    final String alias;

    AppIcons(String id, String alias) {
        this.id = id;
        this.alias = alias;
    }

    static AppIcons from(Object value) {
        for (AppIcons icon : values()) {
            if (icon.id.equals(value)) return icon;
        }
        throw new IllegalArgumentException("Invalid app icon: " + value);
    }
}
