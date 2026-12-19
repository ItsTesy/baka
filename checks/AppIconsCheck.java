package sh.tesy.baka;

public final class AppIconsCheck {
    public static void main(String[] args) {
        if (AppIcons.from("anime") != AppIcons.ANIME
                || AppIcons.from("chibi") != AppIcons.CHIBI
                || AppIcons.from("classic") != AppIcons.CLASSIC
                || AppIcons.from("mono") != AppIcons.MONO
                || AppIcons.from("night") != AppIcons.NIGHT
                || AppIcons.from("paper") != AppIcons.PAPER
                || AppIcons.from("rose-anime") != AppIcons.ROSE_ANIME
                || AppIcons.from("rose") != AppIcons.ROSE
                || AppIcons.from("mint") != AppIcons.MINT) {
            throw new AssertionError("Valid icon selection failed");
        }
        Object[] invalid = {null, true, 1, new String[] {"anime"}, "", "ANIME", " anime", "anime ", "unknown", "custom"};
        for (Object value : invalid) {
            try {
                AppIcons.from(value);
                throw new AssertionError("Invalid icon accepted: " + value);
            } catch (IllegalArgumentException expected) {
            }
        }
        System.out.println("App icon ID validation passed");
    }
}
