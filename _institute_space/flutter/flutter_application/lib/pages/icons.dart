import 'package:flutter/material.dart';

const icons = [
  (icon: Icons.home, color: Colors.blue, label: 'home'),
  (icon: Icons.favorite, color: Colors.pink, label: 'favorite'),
  (icon: Icons.star, color: Colors.yellow, label: 'star'),
  (icon: Icons.search, color: Colors.black, label: 'search'),
  (icon: Icons.settings, color: Colors.grey, label: 'settings'),
  (icon: Icons.delete, color: Colors.redAccent, label: 'delete'),
];

const starIcons = [16, 24, 36, 48];

class IconsDemo extends StatelessWidget {
  const IconsDemo({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.all(22),
      child: Column(
        children: [
          Expanded(
            child: GridView.count(
              crossAxisCount: 3,
              mainAxisExtent: 250,
              children: icons.map((icon) => Align(
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      spacing: 12,
                      children: [
                        Icon(icon.icon, color: icon.color, size: 40),
                        Text('Icons.${icon.label}', style: const TextStyle(fontSize: 12)),
                      ],
                    ),
                  ),
                ))
              ).toList(),
            ),
          ),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            spacing: 96,
            children: starIcons.map((size) => Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.star, color: Colors.yellow, size: size.toDouble()),
                Text('size: $size', style: const TextStyle(fontSize: 12)),
              ],
            )).toList(),
          )
        ],
      )
    );
  }
}
