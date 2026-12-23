// 当前业务共用的无损小数与上海时间边界。
using AIIS.Backend.Common.Serialization;
using AIIS.Backend.Common.Time;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace AIIS.Backend.Tests.Domain;

[TestClass]
public sealed class InputTests
{
    [TestMethod]
    public void ExactDecimalGrammarAndBounds()
    {
        foreach (string text in new[] { " +001.2300e+1 ", "\t12.3000\r\n", "12.", ".30", "1e2", "00001.2300000000000000000000000000000000000" })
            Assert.IsTrue(ExactDecimal.TryParse(text, 12, 4, out _), text);
        foreach (string text in new[] { "", "+", ".", "1 2", "1,234", "NaN", "Infinity", "１", "1.000000000000000000000000000000000000001", "99999999.99991", "100000000", "1e999999999", "1e-999999999", "1e+", "(1)", "$1", "\u00a01\u00a0" })
            Assert.IsFalse(ExactDecimal.TryParse(text, 12, 4, out _), text);
        Assert.IsTrue(ExactDecimal.TryParse("99999999.999900000", 12, 4, out decimal max)); Assert.AreEqual(99999999.9999m, max);
        Assert.IsTrue(ExactDecimal.TryParse("1e2", 12, 4, out decimal parsed));
        Assert.AreEqual(100m, parsed);
    }

    [TestMethod]
    public void BusinessTimeDoesNotUseProcessTimeZone()
    {
        var value = new DateTime(2026, 10, 28, 0, 0, 1, DateTimeKind.Unspecified);
        Assert.AreEqual("2026-10-28T00:00:01+08:00", BusinessTime.Format(value));
        Assert.AreEqual("2026-10-28T00:00:01+08:00", BusinessTime.Format(DateTime.SpecifyKind(value, DateTimeKind.Utc)));
    }
}
