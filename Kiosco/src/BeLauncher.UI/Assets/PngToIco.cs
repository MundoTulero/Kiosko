using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

class PngToIco
{
    static void Main(string[] args)
    {
        if (args.Length < 2)
        {
            Console.WriteLine("Usage: PngToIco <input.png> <output.ico>");
            return;
        }

        string inputPath = args[0];
        string outputPath = args[1];

        using (Bitmap source = (Bitmap)Image.FromFile(inputPath))
        {
            int[] sizes = { 256, 128, 64, 48, 32, 16 };
            using (FileStream fs = new FileStream(outputPath, FileMode.Create))
            {
                using (BinaryWriter bw = new BinaryWriter(fs))
                {
                    // ICONDIR Header
                    bw.Write((short)0); // Reserved
                    bw.Write((short)1); // Type (1 for Icon)
                    bw.Write((short)sizes.Length); // Image Count

                    long directoryOffset = fs.Position;
                    int dataOffset = 6 + (16 * sizes.Length);

                    // Placeholder for directory entries
                    bw.Write(new byte[16 * sizes.Length]);

                    for (int i = 0; i < sizes.Length; i++)
                    {
                        int size = sizes[i];
                        byte[] imageData;

                        if (size == 256)
                        {
                            // For 256x256, we can use the original PNG data if it matches size
                            // But for consistency, let's just use PNG format for all high-res
                            imageData = GetPngData(source, 256);
                        }
                        else
                        {
                            imageData = GetPngData(source, size);
                        }

                        long currentPos = fs.Position;

                        // Write directory entry at directoryOffset + i*16
                        fs.Seek(directoryOffset + (i * 16), SeekOrigin.Begin);
                        bw.Write((byte)(size == 256 ? 0 : size)); // Width
                        bw.Write((byte)(size == 256 ? 0 : size)); // Height
                        bw.Write((byte)0); // Color Count
                        bw.Write((byte)0); // Reserved
                        bw.Write((short)1); // Color Planes
                        bw.Write((short)32); // Bits per pixel
                        bw.Write(imageData.Length); // Image Size
                        bw.Write(dataOffset); // Image Offset
                        
                        // Write image data back at the end
                        fs.Seek(currentPos, SeekOrigin.Begin);
                        bw.Write(imageData);

                        dataOffset += imageData.Length;
                    }
                }
            }
        }
        Console.WriteLine("ICO created successfully: " + outputPath);
    }

    static byte[] GetPngData(Bitmap source, int size)
    {
        using (Bitmap resized = new Bitmap(size, size))
        {
            using (Graphics g = Graphics.FromImage(resized))
            {
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.SmoothingMode = SmoothingMode.HighQuality;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                g.DrawImage(source, 0, 0, size, size);
            }
            using (MemoryStream ms = new MemoryStream())
            {
                resized.Save(ms, ImageFormat.Png);
                return ms.ToArray();
            }
        }
    }
}
