import 'package:flutter/material.dart';

const alignments = MainAxisAlignment.values;
const variant = Axis.vertical;


class RoundedColorBox extends StatelessWidget {
  const RoundedColorBox({super.key, required this.color});

  final Color color;

  @override
  Widget build(BuildContext context) {
    return SizedBox.square(
      dimension: 28,
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: color,
          borderRadius: const BorderRadius.all(Radius.circular(6)),
        ),
      ),
    );
  }
}

class AlignmentsDemo extends StatelessWidget {
  const AlignmentsDemo({super.key});

  @override
  Widget build(BuildContext context) {
    final isVertical = variant == Axis.vertical;
    final examples = [
      for (final alignment in alignments)
        Padding(
          padding: EdgeInsets.only(bottom: isVertical ? 0 : 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 8,
            children: [
              Text(alignment.name),
              Card(
                margin: EdgeInsets.zero,
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: SizedBox(
                    height: isVertical ? 160 : null,
                    width: isVertical ? 88 : null,
                    child: Flex(
                      direction: variant,
                      mainAxisAlignment: alignment,
                      spacing: 4,
                      children: const [
                        RoundedColorBox(color: Colors.red),
                        RoundedColorBox(color: Colors.green),
                        RoundedColorBox(color: Colors.blue),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
    ];

    return ListView(
      padding: const EdgeInsets.all(24),
      children: [
        if (isVertical)
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 16,
              children: examples,
            ),
          )
        else
          ...examples,
      ],
    );
  }
}
