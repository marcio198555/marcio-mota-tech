package com.motagames.arrows;

import androidx.core.content.FileProvider;

/**
 * Gives other apps the picture the player shares (res/xml/share_paths.xml says
 * which folder). A class of its own, so that it never clashes with a
 * FileProvider declared by a library.
 */
public final class ShareProvider extends FileProvider {
}
