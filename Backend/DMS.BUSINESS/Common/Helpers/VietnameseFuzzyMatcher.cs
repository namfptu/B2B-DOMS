using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace DMS.BUSINESS.Common.Helpers
{
    public static partial class VietnameseFuzzyMatcher
    {
        public static string Normalize(string? input)
        {
            if (string.IsNullOrWhiteSpace(input))
                return string.Empty;

            var lower = input.Trim().ToLowerInvariant()
                .Replace('đ', 'd');

            var decomposed = lower.Normalize(NormalizationForm.FormD);
            var sb = new StringBuilder(decomposed.Length);
            foreach (var ch in decomposed)
            {
                if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark)
                {
                    sb.Append(ch);
                }
            }

            var noDiacritics = sb.ToString().Normalize(NormalizationForm.FormC);
            var alnumOnly = NonAlnumRegex().Replace(noDiacritics, " ");
            return MultiSpaceRegex().Replace(alnumOnly, " ").Trim();
        }

        public static double ComputeSimilarity(string? query, string? candidate)
        {
            var q = Normalize(query);
            var c = Normalize(candidate);

            if (string.IsNullOrEmpty(q) || string.IsNullOrEmpty(c))
                return 0d;

            if (q == c)
                return 1d;

            double containsScore = 0d;
            if (c.Contains(q, StringComparison.Ordinal) || q.Contains(c, StringComparison.Ordinal))
            {
                var minLen = Math.Min(q.Length, c.Length);
                var maxLen = Math.Max(q.Length, c.Length);
                containsScore = 0.82 + 0.16 * ((double)minLen / maxLen);
            }

            var qTokens = q.Split(' ', StringSplitOptions.RemoveEmptyEntries);
            var cTokens = c.Split(' ', StringSplitOptions.RemoveEmptyEntries);
            double tokenScore = 0d;
            if (qTokens.Length > 0 && cTokens.Length > 0)
            {
                int matched = 0;
                foreach (var qt in qTokens)
                {
                    if (cTokens.Any(ct => ct == qt || LevenshteinSimilarity(qt, ct) >= 0.8))
                    {
                        matched++;
                    }
                }

                var recall = (double)matched / qTokens.Length;
                var precision = (double)matched / cTokens.Length;
                tokenScore = (0.72 * recall + 0.28 * precision) * 0.95;
            }

            var levScore = LevenshteinSimilarity(q, c);
            return Math.Clamp(Math.Max(containsScore, Math.Max(tokenScore, levScore)), 0d, 1d);
        }

        public static (T? Match, double Confidence) FindBestMatch<T>(
            string? query,
            IEnumerable<T> candidates,
            Func<T, IEnumerable<string?>> textSelector,
            double minThreshold = 0.45)
        {
            if (string.IsNullOrWhiteSpace(query))
                return (default, 0d);

            T? bestItem = default;
            double bestScore = 0d;

            foreach (var candidate in candidates)
            {
                var texts = textSelector(candidate);
                double candidateBest = 0d;
                foreach (var text in texts)
                {
                    if (string.IsNullOrWhiteSpace(text)) continue;
                    var score = ComputeSimilarity(query, text);
                    if (score > candidateBest)
                    {
                        candidateBest = score;
                    }
                }

                if (candidateBest > bestScore)
                {
                    bestScore = candidateBest;
                    bestItem = candidate;
                }
            }

            return bestScore >= minThreshold
                ? (bestItem, Math.Round(bestScore, 2))
                : (default, Math.Round(bestScore, 2));
        }

        private static double LevenshteinSimilarity(string a, string b)
        {
            var maxLen = Math.Max(a.Length, b.Length);
            if (maxLen == 0) return 1d;
            var distance = LevenshteinDistance(a, b);
            return 1d - (double)distance / maxLen;
        }

        private static int LevenshteinDistance(string s, string t)
        {
            var n = s.Length;
            var m = t.Length;
            if (n == 0) return m;
            if (m == 0) return n;

            var prev = new int[m + 1];
            var curr = new int[m + 1];

            for (int j = 0; j <= m; j++)
                prev[j] = j;

            for (int i = 1; i <= n; i++)
            {
                curr[0] = i;
                for (int j = 1; j <= m; j++)
                {
                    var cost = s[i - 1] == t[j - 1] ? 0 : 1;
                    curr[j] = Math.Min(
                        Math.Min(curr[j - 1] + 1, prev[j] + 1),
                        prev[j - 1] + cost);
                }
                (prev, curr) = (curr, prev);
            }

            return prev[m];
        }

        [GeneratedRegex(@"[^a-z0-9\s]")]
        private static partial Regex NonAlnumRegex();

        [GeneratedRegex(@"\s+")]
        private static partial Regex MultiSpaceRegex();
    }
}
