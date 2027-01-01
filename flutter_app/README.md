# Taxelea (Flutter)

    flutter create --platforms=android,ios --org com.taxelea .
    rm -rf test
    flutter pub get
    dart run flutter_launcher_icons
    flutter run

## Keep only `main`
Run after your new work is committed to main and pushed.

    git switch main && git pull
    git fetch --all --prune
    git branch -a                                    # list all branches
    git log --oneline main..origin/taxelea-app       # review: 1 unmerged README commit
    git push origin --delete study-workspace         # already merged
    git push origin --delete taxelea-app             # discards that 1 commit
    git branch --merged main | grep -vE '^\*| main$' | xargs -r git branch -d
    git branch                                       # any left are unmerged; delete with: git branch -D NAME
