// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using System.Security.Cryptography;

namespace IrbidChamberSite.Helpers;

// Turns a password into a hash, and checks a password against a saved hash.
// We never save the real password: if the database leaks, the passwords stay hidden.
public static class PasswordHelper
{
    private const int SaltSize = 16;
    private const int HashSize = 32;
    private const int Iterations = 100000;

    // Returns "salt.hash" as text. The salt is random, so the same password gives a different result each time.
    public static string Hash(string password)
    {
        byte[] salt = RandomNumberGenerator.GetBytes(SaltSize);
        byte[] hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, Iterations, HashAlgorithmName.SHA256, HashSize);
        return Convert.ToBase64String(salt) + "." + Convert.ToBase64String(hash);
    }

    // Hashes the typed password with the saved salt and compares the two hashes.
    public static bool Verify(string password, string savedHash)
    {
        string[] parts = savedHash.Split('.');
        if (parts.Length != 2)
        {
            return false;
        }

        byte[] salt = Convert.FromBase64String(parts[0]);
        byte[] expected = Convert.FromBase64String(parts[1]);
        byte[] actual = Rfc2898DeriveBytes.Pbkdf2(password, salt, Iterations, HashAlgorithmName.SHA256, expected.Length);

        // Compares in a way that does not leak timing information.
        return CryptographicOperations.FixedTimeEquals(actual, expected);
    }
}
